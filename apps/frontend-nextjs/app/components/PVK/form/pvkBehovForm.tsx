'use client'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EnvelopeClosedIcon,
  ExclamationmarkTriangleIcon,
  InformationSquareIcon,
} from '@navikt/aksel-icons'
import {
  BodyLong,
  Button,
  Checkbox,
  CheckboxGroup,
  CopyButton,
  Heading,
  InfoCard,
  InlineMessage,
  Link,
  List,
  LocalAlert,
  Radio,
  RadioGroup,
  ReadMore,
} from '@navikt/ds-react'
import { Field, FieldArray, FieldArrayRenderProps, FieldProps, Formik, FormikHelpers } from 'formik'
import { useRouter } from 'next/navigation'
import { FunctionComponent, RefObject, useContext, useRef, useState } from 'react'
import {
  createPvkDokument,
  getPvkDokumentByEtterlevelseDokumentId,
  mapPvkDokumentToFormValue,
  updatePvkDokument,
} from '@/api/pvkDokument/pvkDokumentApi'
import { ExternalLink } from '@/components/common/externalLink/externalLink'
import { FieldWrapper } from '@/components/common/fieldWrapper/fieldWrapper'
import { Form } from '@/components/common/form/Form'
import { Markdown } from '@/components/common/markdown/markdown'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { UnsavedChangesGuard } from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import UnsavedModalAlert from '@/components/common/unsavedModalAlert/unsavedModalAlert'
import { StickyFooterButtonLayout } from '@/components/others/layout/content/content'
import AlertPvoUnderArbeidModal from '@/components/pvoTilbakemelding/common/alertPvoUnderArbeidModal'
import { IBehandlingensLivslop } from '@/constants/etterlevelseDokumentasjon/behandlingensLivslop/behandlingensLivslopConstants'
import { IEtterlevelseDokumentasjon } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonConstants'
import {
  EPvkVurdering,
  IPvkDokument,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import { EListName, ICode } from '@/constants/kodeverk/kodeverkConstants'
import { CodelistContext } from '@/provider/kodeverk/kodeverkProvider'
import {
  etterlevelseDokumentasjonIdUrl,
  etterlevelsesDokumentasjonEditUrl,
} from '@/routes/etterlevelseDokumentasjon/etterlevelseDokumentasjonRoutes'
import {
  pvkDokumentasjonBehandlingsenArtOgOmfangUrl,
  pvkDokumentasjonBehandlingsenLivslopUrl,
  pvkDokumentasjonPvkBehovUrl,
  pvkDokumentasjonStepUrl,
} from '@/routes/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensvurderingRoutes'
import {
  isReadOnlyPvkStatus,
  skalHaPvkDokument,
} from '@/util/etterlevelseDokumentasjon/pvkDokument/pvkDokumentUtils'
import pvkBehovSchema from './pvkBehovSchema'

type TProps = {
  pvkDokument: IPvkDokument
  setPvkDokument: (state: IPvkDokument) => void
  etterlevelseDokumentasjon: IEtterlevelseDokumentasjon
  profilering: boolean | null
  automatiskBehandling: boolean | null
  saerligKategorier: boolean
  ytterligereEgenskaper: ICode[]
  behandlingensLivslop?: IBehandlingensLivslop
  artOgOmfangId?: string
}

const PvkBehovForm: FunctionComponent<TProps> = ({
  pvkDokument,
  setPvkDokument,
  etterlevelseDokumentasjon,
  profilering,
  automatiskBehandling,
  saerligKategorier,
  ytterligereEgenskaper,
  behandlingensLivslop,
  artOgOmfangId,
}) => {
  const router = useRouter()
  const formRef: RefObject<any> = useRef(undefined)

  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState<boolean>(false)
  const [urlToNavigate, setUrlToNavigate] = useState<string>('')
  const [isPvoAlertModalOpen, setIsPvoAlertModalOpen] = useState<boolean>(false)
  const [savedAlert, setSavedAlert] = useState<boolean>(false)
  const [errorAlert, setErrorAlert] = useState<boolean>(false)

  const codelist = useContext(CodelistContext)

  const submit = async (pvkDokument: IPvkDokument): Promise<void> => {
    if (etterlevelseDokumentasjon) {
      const mutatedPvkDokument: IPvkDokument = {
        ...pvkDokument,
        etterlevelseDokumentId: etterlevelseDokumentasjon.id,
      } as IPvkDokument

      //double check if etterlevelse already exist before submitting
      let existingPvkDokumentId: string = ''
      if (etterlevelseDokumentasjon) {
        const pvkDokument = await getPvkDokumentByEtterlevelseDokumentId(
          etterlevelseDokumentasjon.id
        ).catch(() => undefined)
        if (pvkDokument) {
          existingPvkDokumentId = pvkDokument.id
          mutatedPvkDokument.id = pvkDokument.id
        }
      }

      if (pvkDokument.id || existingPvkDokumentId) {
        if (isReadOnlyPvkStatus(pvkDokument.status)) {
          setIsPvoAlertModalOpen(true)
        } else if (
          pvkDokument &&
          pvkDokument.pvkVurdering === EPvkVurdering.SKAL_UTFORE &&
          pvkDokument.hasPvkDocumentationStarted === true
        ) {
          setErrorAlert(true)
        } else {
          await updatePvkDokument(mutatedPvkDokument)
            .then((response: IPvkDokument) => {
              setPvkDokument(response)
            })
            .finally(() => setSavedAlert(true))
        }
      } else {
        await createPvkDokument(mutatedPvkDokument)
          .then((response: IPvkDokument) => {
            setPvkDokument(response)
            window.history.pushState(
              { savedAlert: true, pvkDokument: response },
              '',
              pvkDokumentasjonPvkBehovUrl(response.etterlevelseDokumentId, response.id)
            )
          })
          .finally(() => setSavedAlert(true))
      }
    }
  }

  return (
    <>
      <Formik
        validateOnChange={false}
        validateOnBlur={false}
        validationSchema={pvkBehovSchema}
        onSubmit={async (values: IPvkDokument, formikHelpers: FormikHelpers<IPvkDokument>) => {
          await submit(values).then(() => {
            formikHelpers.resetForm({ values })
          })
        }}
        initialValues={mapPvkDokumentToFormValue(pvkDokument as IPvkDokument)}
        innerRef={formRef}
      >
        {({ setFieldValue, values, submitForm, dirty, resetForm }) => {
          const checkedYtterligereEgenskaper = values.ytterligereEgenskaper.map(
            (egenskap) => egenskap.code
          )

          return (
            <Form>
              <Heading level='2' size='small' spacing>
                Velg eventuelt øvrige egenskaper som gjelder for behandlingene
              </Heading>

              <InlineMessage status='info' className='mb-4'>
                Disse egenskapene blir enklere å vurdere hvis dere har tegnet{' '}
                <Link
                  href={pvkDokumentasjonBehandlingsenLivslopUrl(
                    etterlevelseDokumentasjon.id,
                    behandlingensLivslop?.id ? behandlingensLivslop.id : 'ny'
                  )}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline'
                >
                  behandlingens livsløp (åpner i en ny fane)
                </Link>{' '}
                og{' '}
                <Link
                  href={pvkDokumentasjonBehandlingsenArtOgOmfangUrl(
                    etterlevelseDokumentasjon.id,
                    artOgOmfangId || 'ny'
                  )}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline'
                >
                  vurdert behandlingens art og omfang (åpner i en ny fane).
                </Link>
              </InlineMessage>

              <div id='ytterligere-egenskaper'>
                <FieldArray name='ytterligereEgenskaper'>
                  {(fieldArrayRenderProps: FieldArrayRenderProps) => (
                    <CheckboxGroup
                      legend='Velg egenskaper:'
                      value={checkedYtterligereEgenskaper}
                      onChange={(selected: string[]) => {
                        fieldArrayRenderProps.form.setFieldValue(
                          'ytterligereEgenskaper',
                          selected.map((egenskapId: string) =>
                            codelist.utils.getCode(EListName.YTTERLIGERE_EGENSKAPER, egenskapId)
                          )
                        )
                      }}
                    >
                      {ytterligereEgenskaper.map((egenskap: ICode) => (
                        <Checkbox key={egenskap.code} value={egenskap.code}>
                          {egenskap.shortName}
                        </Checkbox>
                      ))}
                    </CheckboxGroup>
                  )}
                </FieldArray>
              </div>

              {(checkedYtterligereEgenskaper.length > 0 ||
                profilering ||
                automatiskBehandling ||
                saerligKategorier) && (
                <InfoCard className='mb-5 mt-10' data-color='info' size='medium' as='section'>
                  <InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
                    Data som hentes og svarene dere har oppgitt gir en indikasjon på at det kan være
                    behov for gjennomføring av PVK. Likevel er dere ansvarlige for å vurdere behov.
                  </InfoCard.Message>
                </InfoCard>
              )}

              <Heading level='2' size='medium' className='mt-10' spacing>
                Vurdering av behov for PVK
              </Heading>

              <ReadMore className='mb-4' header='Lurer dere fortsatt på om det er behov for PVK?'>
                <div className='mb-5'>
                  <ExternalLink href='https://www.datatilsynet.no/rettigheter-og-plikter/virksomhetenes-plikter/vurdering-av-personvernkonsekvenser/nar-er-risiko-hoy/'>
                    Les Datatilsynets veiledning om Når risiko er høy
                  </ExternalLink>
                </div>
                Personvernombudet (PVO) kan hjelpe dere å vurdere om dere skal gjøre en PVK. Ta
                kontakt via mail.
                <CopyButton
                  className='mt-3 border-2 border-solid'
                  variant='action'
                  copyText='pvk@nav.no'
                  text='Kopier PVO sin e-postadresse'
                  activeText='E-postadressen er kopiert'
                  icon={<EnvelopeClosedIcon aria-hidden />}
                />
              </ReadMore>

              <FieldWrapper marginBottom marginTop>
                <Field name='pvkVurdering'>
                  {(fieldProps: FieldProps) => (
                    <RadioGroup
                      legend='Hvilken vurdering har dere kommet fram til?'
                      value={fieldProps.field.value}
                      onChange={(value) => {
                        fieldProps.form.setFieldValue('pvkVurdering', value)
                      }}
                    >
                      <Radio
                        value={EPvkVurdering.SKAL_UTFORE}
                        description='Dette valget innebærer innsending av PVK-en til personvernombudets vurdering.'
                      >
                        Vi skal gjennomføre en PVK
                      </Radio>
                      <Radio
                        value={EPvkVurdering.LEGGE_OVER_EKSISTERENDE}
                        description='Dette valget forutsetter at PVK-materien legges inn as-is, og at det dermed ikke er behov for en ny vurdering hos personvernombudet. Det blir imidlertid mulig for risikoeier å godkjenne PVK-en digitalt.'
                      >
                        Vi skal legge over en eksisterende, godkjent PVK fra Word
                      </Radio>
                      <Radio value={EPvkVurdering.ALLEREDE_UTFORT}>
                        Vi beholder vår eksisterende, godkjente PVK i Word
                      </Radio>
                      <Radio value={EPvkVurdering.SKAL_IKKE_UTFORE}>
                        Vi skal ikke gjennomføre PVK
                      </Radio>
                    </RadioGroup>
                  )}
                </Field>
              </FieldWrapper>

              {(values.pvkVurdering === EPvkVurdering.ALLEREDE_UTFORT ||
                values.pvkVurdering === EPvkVurdering.LEGGE_OVER_EKSISTERENDE) && (
                <div className='my-5'>
                  <BodyLong>Følgende dokumenter er lagt inn under Dokumentegenskaper:</BodyLong>
                  <List as='ul'>
                    {etterlevelseDokumentasjon.risikovurderinger.length > 0 &&
                      etterlevelseDokumentasjon.risikovurderinger.map((vurdering, index) => (
                        <List.Item key={`${index}_vurdering`}>
                          <Markdown source={vurdering} />
                        </List.Item>
                      ))}

                    {etterlevelseDokumentasjon.risikovurderinger.length === 0 && (
                      <List.Item>ingen dokumenter funnet</List.Item>
                    )}
                  </List>

                  {values.pvkVurdering === EPvkVurdering.ALLEREDE_UTFORT && (
                    <InfoCard data-color='warning' className='mt-5'>
                      <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                        <Link
                          href={etterlevelsesDokumentasjonEditUrl(etterlevelseDokumentasjon.id)}
                          target='_blank'
                          rel='noopener noreferrer'
                          aria-label='redigere etterlevelsesdokumentasjon'
                        >
                          Legg inn lenken til deres Word-dokument under Rediger dokumentegenskaper.
                          (åpner i en ny fane).
                        </Link>
                      </InfoCard.Message>
                    </InfoCard>
                  )}

                  {values.pvkVurdering === EPvkVurdering.LEGGE_OVER_EKSISTERENDE && (
                    <InfoCard data-color='warning' className='mt-5'>
                      <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                        <Link
                          href={etterlevelsesDokumentasjonEditUrl(etterlevelseDokumentasjon.id)}
                          target='_blank'
                          rel='noopener noreferrer'
                          aria-label='redigere etterlevelsesdokumentasjon'
                        >
                          Legg inn lenken til deres Word-dokument under Rediger dokumentegenskaper.
                          (åpner i en ny fane).
                        </Link>
                        Når dere nå lagrer valget om overføring fra Word, opprettes en digital PVK
                        hvor dere legger over innholdet.
                      </InfoCard.Message>
                    </InfoCard>
                  )}
                </div>
              )}

              {values.pvkVurdering !== EPvkVurdering.UNDEFINED &&
                values.pvkVurdering !== EPvkVurdering.SKAL_UTFORE && (
                  <TextAreaField
                    rows={5}
                    noPlaceholder
                    label='Begrunn vurderingen deres'
                    name='pvkVurderingsBegrunnelse'
                  />
                )}

              {savedAlert && !dirty && (
                <LocalAlert
                  className='mt-5'
                  status='success'
                  role='region'
                  aria-label='Lagringsstatus'
                >
                  <LocalAlert.Header>
                    <LocalAlert.Title>Lagring vellykket</LocalAlert.Title>
                    <LocalAlert.CloseButton onClick={() => setSavedAlert(false)} />
                  </LocalAlert.Header>
                </LocalAlert>
              )}

              <div role='status' aria-atomic='true' className='sr-only'>
                {savedAlert && !dirty && 'Lagring vellykket'}
              </div>

              {errorAlert && (
                <LocalAlert
                  className='mt-5'
                  status='error'
                  role='region'
                  aria-label='Feil ved lagring'
                >
                  <LocalAlert.Header>
                    <LocalAlert.Title>
                      Kan ikke oppdatere vurderingen fordi personvernkonsekvensevurderingen pågår.
                    </LocalAlert.Title>
                    <LocalAlert.CloseButton onClick={() => setErrorAlert(false)} />
                  </LocalAlert.Header>
                </LocalAlert>
              )}

              <div role='alert' aria-atomic='true' className='sr-only'>
                {errorAlert &&
                  'Kan ikke oppdatere vurderingen fordi personvernkonsekvensvurderingen pågår.'}
              </div>

              <div className='flex items-center mt-5 gap-2'>
                <Button
                  type='button'
                  variant='primary'
                  onClick={async () => {
                    await submitForm()
                  }}
                >
                  Lagre
                </Button>

                <Button
                  type='button'
                  variant='secondary'
                  onClick={() => {
                    resetForm()
                  }}
                >
                  Forkast endringer
                </Button>

                <Button
                  type='button'
                  variant='tertiary'
                  onClick={() => {
                    setFieldValue('pvkVurdering', EPvkVurdering.UNDEFINED)
                    setFieldValue('pvkVurderingsBegrunnelse', '')
                    setFieldValue('ytterligereEgenskaper', [])
                  }}
                >
                  Nullstill alle svar
                </Button>
              </div>

              <StickyFooterButtonLayout>
                <Button
                  icon={<ChevronLeftIcon aria-hidden />}
                  iconPosition='left'
                  type='button'
                  variant='tertiary'
                  onClick={() => {
                    if (dirty) {
                      setIsUnsavedModalOpen(true)
                      setUrlToNavigate(etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon.id))
                    } else {
                      router.push(etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon.id))
                    }
                  }}
                >
                  Gå til Temaoversikt
                </Button>
                {pvkDokument && pvkDokument.id && skalHaPvkDokument(pvkDokument.pvkVurdering) && (
                  <Button
                    icon={<ChevronRightIcon aria-hidden />}
                    iconPosition='right'
                    type='button'
                    variant={'tertiary'}
                    onClick={() => {
                      if (dirty) {
                        setIsUnsavedModalOpen(true)
                        setUrlToNavigate(
                          pvkDokumentasjonStepUrl(etterlevelseDokumentasjon.id, pvkDokument.id, 1)
                        )
                      } else {
                        router.push(
                          pvkDokumentasjonStepUrl(etterlevelseDokumentasjon.id, pvkDokument.id, 1)
                        )
                      }
                    }}
                  >
                    Gå til PVK
                  </Button>
                )}
              </StickyFooterButtonLayout>
            </Form>
          )
        }}
      </Formik>

      <AlertPvoUnderArbeidModal
        isOpen={isPvoAlertModalOpen}
        onClose={() => setIsPvoAlertModalOpen(false)}
        pvkDokumentId={pvkDokument.id}
      />

      <UnsavedModalAlert
        isOpen={isUnsavedModalOpen}
        setIsOpen={setIsUnsavedModalOpen}
        urlToNavigate={urlToNavigate}
        formRef={formRef}
      />

      <UnsavedChangesGuard
        formRef={formRef}
        navigateUrl={etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon.id)}
      />
    </>
  )
}

export default PvkBehovForm
