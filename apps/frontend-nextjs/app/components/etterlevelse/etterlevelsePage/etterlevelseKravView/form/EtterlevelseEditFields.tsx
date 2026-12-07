'use client'

import { InformationSquareIcon } from '@navikt/aksel-icons'
import { Events } from '@navikt/analytics-types'
import {
  BodyShort,
  Button,
  Checkbox,
  CheckboxGroup,
  ErrorSummary,
  InfoCard,
  Label,
  LocalAlert,
  Modal,
} from '@navikt/ds-react'
import { Formik, FormikErrors, FormikProps, validateYupSchema, yupToFormErrors } from 'formik'
import _ from 'lodash'
import moment from 'moment'
import { useRouter } from 'next/navigation'
import { FunctionComponent, RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { getDocumentRelationByToIdAndRelationType } from '@/api/dokumentRelasjon/dokumentRelasjonApi'
import {
  getEtterlevelserByEtterlevelseDokumentasjonIdKravNumber,
  mapEtterlevelseToFormValue,
} from '@/api/etterlevelse/etterlevelseApi'
import { Form } from '@/components/common/form/Form'
import { DateField } from '@/components/common/inputs'
import {
  UnsavedChangesGuard,
  bypassUnsavedGuard,
} from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import {
  ERelationType,
  IDocumentRelation,
} from '@/constants/etterlevelseDokumentasjon/dokumentRelasjon/dokumentRelasjonConstants'
import {
  EEtterlevelseStatus,
  IEtterlevelse,
  ISuksesskriterieBegrunnelse,
} from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import { TEtterlevelseDokumentasjonQL } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonConstants'
import { EEtterlevelseDokumentFormConstants } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonForm/etterlevelseDokumentasjonFormConstants'
import { EKravStatus, ISuksesskriterie, TKravQL } from '@/constants/krav/kravConstants'
import { etterlevelseDokumentasjonIdUrl } from '@/routes/etterlevelseDokumentasjon/etterlevelseDokumentasjonRoutes'
import { sporInnblikkHendelse } from '@/util/analytics/innblikk'
import { env } from '@/util/env/env'
import { TKravNavigationGroup } from '@/util/etterlevelseDokumentasjon/etterlevelseDokumentasjonUtil'
import { syncEtterlevelseKriterieBegrunnelseWithKrav } from '@/util/etterlevelseUtil/etterlevelseUtil'
import { EtterlevelseViewFields } from '../../readOnly/etterlevelseViewFields'
import KravNavigationButtons, { TKravNavigationTarget } from '../kravNavigationButtons'
import { etterlevelseSchema } from './etterlevelseSchema'
import SuksesskriterieErrorFields from './suksesskriterieErrorFields'
import { SuksesskriterierBegrunnelseEdit } from './suksesskriterierBegrunnelseEdit'

type TEditProps = {
  krav: TKravQL
  etterlevelse: IEtterlevelse
  submit: (etterlevelse: IEtterlevelse) => Promise<void>
  formRef?: RefObject<any>
  varsleMelding?: string
  disableEdit: boolean
  editedEtterlevelse?: IEtterlevelse
  etterlevelseDokumentasjon?: TEtterlevelseDokumentasjonQL
  isPreview: boolean
  etterlevelseDokStatusAlert: boolean
  setEtterlevelseDokStatusAlert: (state: boolean) => void
  forrigeKravUrl: string
  nesteKravUrl: string
  forrigeTema?: TKravNavigationTarget
  nesteTema?: TKravNavigationTarget
  kravGrupper?: TKravNavigationGroup[]
  forrigeSuksesskriterier?: ISuksesskriterie[]
  errorMessage: string
  setErrorMessage: (value: string) => void
}

const EtterlevelseEditFields: FunctionComponent<TEditProps> = ({
  krav,
  etterlevelse,
  submit,
  formRef,
  disableEdit,
  editedEtterlevelse,
  etterlevelseDokumentasjon,
  isPreview,
  etterlevelseDokStatusAlert,
  setEtterlevelseDokStatusAlert,
  forrigeKravUrl,
  nesteKravUrl,
  forrigeTema,
  nesteTema,
  kravGrupper,
  forrigeSuksesskriterier,
  errorMessage,
  setErrorMessage,
}) => {
  const [etterlevelseStatus] = useState<string>(
    editedEtterlevelse
      ? editedEtterlevelse.status
      : etterlevelse.status || EEtterlevelseStatus.UNDER_REDIGERING
  )
  const [isOppfylesSenere, setOppfylesSenere] = useState<boolean>(
    etterlevelseStatus === EEtterlevelseStatus.OPPFYLLES_SENERE
  )
  const [isAvbrytModalOpen, setIsAvbryModalOpen] = useState<boolean>(false)
  const [pendingNavUrl, setPendingNavUrl] = useState<string | undefined>(undefined)

  const [morDokumentRelasjon, setMorDokumentRelasjon] = useState<IDocumentRelation>()
  const [morEtterlevelse, setMorEtterlevelse] = useState<IEtterlevelse>()

  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const [validateOnBlur, setValidateOnBlur] = useState(false)
  const [submitClick, setSubmitClick] = useState<boolean>(false)
  const [isIkkeBehovForRevurdering, setIsIkkeBehovForRevurdering] = useState<boolean>(
    editedEtterlevelse
      ? editedEtterlevelse.ikkeBehovForRevurdering
      : etterlevelse.ikkeBehovForRevurdering
  )

  const router = useRouter()
  const initialValues = mapEtterlevelseToFormValue(editedEtterlevelse || etterlevelse, krav)
  const newVersjonDate = useMemo(() => {
    if (etterlevelseDokumentasjon && etterlevelseDokumentasjon.etterlevelseDokumentVersjon >= 2) {
      const currentVersion = etterlevelseDokumentasjon.etterlevelseDokumentVersjon
      return etterlevelseDokumentasjon.versjonHistorikk.filter(
        (historikk) => historikk.versjon === currentVersion - 1
      )[0].nyVersjonOpprettetDato
    } else {
      return ''
    }
  }, [etterlevelseDokumentasjon])

  useEffect(() => {
    ;(async () => {
      if (etterlevelseDokumentasjon)
        await getDocumentRelationByToIdAndRelationType(
          etterlevelseDokumentasjon.id,
          ERelationType.ARVER
        ).then((resp) => {
          if (resp.length !== 0) {
            setMorDokumentRelasjon(resp[0])
          }
        })
    })()
  }, [])

  useEffect(() => {
    ;(async () => {
      if (morDokumentRelasjon) {
        await getEtterlevelserByEtterlevelseDokumentasjonIdKravNumber(
          morDokumentRelasjon.fromDocument,
          krav.kravNummer
        ).then((resp) => {
          const morEtterlevelse = resp.content.filter(
            (morEtterlevelse) => morEtterlevelse.kravVersjon === krav.kravVersjon
          )[0]
          setMorEtterlevelse(morEtterlevelse)
        })
      }
    })()
  }, [morDokumentRelasjon])

  useEffect(() => {
    if (!_.isEmpty(formRef?.current.errors) && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [submitClick])

  return (
    <div className='w-full'>
      <Formik
        onSubmit={(values) => {
          const suksesskriterieBegrunnelserUnchanged = _.isEqual(
            _.sortBy(initialValues.suksesskriterieBegrunnelser, 'suksesskriterieId'),
            _.sortBy(values.suksesskriterieBegrunnelser, 'suksesskriterieId')
          )
          return submit({
            ...values,
            ikkeBehovForRevurdering: suksesskriterieBegrunnelserUnchanged
              ? values.ikkeBehovForRevurdering
              : false,
            endretInnholdDato: suksesskriterieBegrunnelserUnchanged
              ? values.endretInnholdDato
              : moment().utc().format('YYYY-MM-DDTHH:mm:ss'),
          })
        }}
        initialValues={initialValues}
        validate={(value) => {
          const mutatedEtterlevelse = value
          value.suksesskriterieBegrunnelser = syncEtterlevelseKriterieBegrunnelseWithKrav(
            value,
            krav
          )

          try {
            validateYupSchema(mutatedEtterlevelse, etterlevelseSchema(), true, {
              status: value.status,
            })
          } catch (err) {
            return yupToFormErrors(err)
          }
        }}
        innerRef={formRef}
        validateOnChange={false}
        validateOnBlur={validateOnBlur}
      >
        {({
          values,
          isSubmitting,
          submitForm,
          errors,
          setFieldError,
          setFieldValue,
          resetForm,
          validateForm,
          dirty,
        }: FormikProps<IEtterlevelse>) => (
          <div className='w-full'>
            {!isPreview && (
              <div className='flex flex-col'>
                <Form>
                  {etterlevelseDokumentasjon &&
                    etterlevelseDokumentasjon.etterlevelseDokumentVersjon >= 2 && (
                      <div>
                        {moment(initialValues.endretInnholdDato).isBefore(
                          newVersjonDate,
                          'second'
                        ) && (
                          <CheckboxGroup
                            className='mb-3'
                            legend='Legg til i Prioritert kravliste'
                            hideLegend
                            onChange={(value: string[]) => {
                              if (value.includes('check')) {
                                setIsIkkeBehovForRevurdering(true)
                                setFieldValue('ikkeBehovForRevurdering', true)
                              } else {
                                setIsIkkeBehovForRevurdering(false)
                                setFieldValue('ikkeBehovForRevurdering', false)
                              }
                            }}
                            value={isIkkeBehovForRevurdering ? ['check'] : []}
                          >
                            <Checkbox
                              value='check'
                              description='Kravet blir satt til lesemodus, men dere kan ombestemme dere senere.  Krav markert som “ikke behov for redigering” kan filtreres bort på temaside for å gi bedre oversikt over hvilke krav som gjenstår å dokumentere.'
                            >
                              Marker dette kravet som “ikke behov for revurdering”
                            </Checkbox>
                          </CheckboxGroup>
                        )}

                        {moment(initialValues.endretInnholdDato).isAfter(
                          newVersjonDate,
                          'second'
                        ) && (
                          <InfoCard data-color='info' className='my-3'>
                            <InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
                              Det er ikke mulig å markere dette kravet som “ikke behov for
                              revurdering” fordi dere har gjort endringer siden siste gang
                              kravdokumentasjonen ble godkjent av risikoeier.
                            </InfoCard.Message>
                          </InfoCard>
                        )}
                      </div>
                    )}

                  <div>
                    {(etterlevelse.status === EEtterlevelseStatus.IKKE_RELEVANT ||
                      etterlevelse.status ===
                        EEtterlevelseStatus.IKKE_RELEVANT_FERDIG_DOKUMENTERT) && (
                      <div className={'mb-12'}>
                        <InfoCard data-color='info' className='mb-1' size='small'>
                          <InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
                            Dette kravet er dokumentert som ikke relevant 20.05.2022
                          </InfoCard.Message>
                        </InfoCard>
                        <Label>Beskrivelse av hvorfor kraver er ikke relevant</Label>
                        <BodyShort>{etterlevelse.statusBegrunnelse}</BodyShort>
                      </div>
                    )}

                    <SuksesskriterierBegrunnelseEdit
                      disableEdit={disableEdit}
                      suksesskriterie={krav.suksesskriterier}
                      forGjenbruk={etterlevelseDokumentasjon?.forGjenbruk}
                      morEtterlevelse={morEtterlevelse}
                      forrigeSuksesskriterier={forrigeSuksesskriterier}
                    />
                  </div>

                  <div className='w-full border-t border-[#071a3636] pt-5'>
                    <div className='w-full flex flex-col min-w-fit mb-4'>
                      <Checkbox
                        checked={isOppfylesSenere}
                        onChange={() => {
                          setOppfylesSenere(!isOppfylesSenere)
                          sporInnblikkHendelse(Events.AVKRYSNINGSBOKS_ENDRET, {
                            tekst: 'Kravet skal etterleves senere',
                            checked: !isOppfylesSenere,
                            kontekst: 'etterlevelse-krav-status',
                            komponentId: 'etterlevelse-form-oppfylles-senere',
                            seksjon: 'etterlevelse',
                            opprinnelse: 'etterlevelse',
                          })
                        }}
                        key={EEtterlevelseStatus.OPPFYLLES_SENERE}
                      >
                        Kravet skal etterleves senere
                      </Checkbox>

                      {isOppfylesSenere && (
                        <div className='w-full' id='fristForFerdigstillelse'>
                          <div className='w-full max-w-42.5'>
                            <DateField name='fristForFerdigstillelse' />
                          </div>
                          {errors.fristForFerdigstillelse && (
                            <LocalAlert status='error' size='small'>
                              <LocalAlert.Header>
                                <LocalAlert.Title>
                                  {errors.fristForFerdigstillelse}
                                </LocalAlert.Title>
                              </LocalAlert.Header>
                            </LocalAlert>
                          )}
                        </div>
                      )}
                    </div>

                    {!_.isEmpty(errors) && (
                      <ErrorSummary
                        ref={errorSummaryRef}
                        heading={EEtterlevelseDokumentFormConstants.ERROR_SUMMARY_HEADING}
                        onClick={() => console.debug(errors)}
                      >
                        {errors.suksesskriterieBegrunnelser && (
                          <SuksesskriterieErrorFields
                            errors={
                              errors.suksesskriterieBegrunnelser as FormikErrors<ISuksesskriterieBegrunnelse>[]
                            }
                          />
                        )}

                        {errors.fristForFerdigstillelse && (
                          <ErrorSummary.Item href={'#fristForFerdigstillelse'}>
                            {errors.fristForFerdigstillelse}
                          </ErrorSummary.Item>
                        )}
                      </ErrorSummary>
                    )}

                    {etterlevelseDokStatusAlert && (
                      <LocalAlert status='error'>
                        <LocalAlert.Header>
                          <LocalAlert.Title>
                            Fordi dette etterlevelsesdokumentet ligger til godkjenning hos
                            risikoeier, vil det ikke være mulig å redigere kravdokumentasjon fram
                            til at dokumentet er godkjent.
                          </LocalAlert.Title>
                          <LocalAlert.CloseButton
                            onClick={() => setEtterlevelseDokStatusAlert(false)}
                          />
                        </LocalAlert.Header>
                      </LocalAlert>
                    )}

                    {errorMessage !== '' && (
                      <LocalAlert status='error'>
                        <LocalAlert.Header>
                          <LocalAlert.Title>{errorMessage}</LocalAlert.Title>
                          <LocalAlert.CloseButton onClick={() => setErrorMessage('')} />
                        </LocalAlert.Header>
                      </LocalAlert>
                    )}

                    <div className='w-full justify-end mt-5'>
                      <div className='flex w-full pb-3 flex-row-reverse'>
                        <Button
                          disabled={disableEdit || isOppfylesSenere}
                          type='button'
                          onClick={async () => {
                            setValidateOnBlur(true)
                            await setFieldValue('status', EEtterlevelseStatus.FERDIG_DOKUMENTERT)
                            values.suksesskriterieBegrunnelser.forEach((skb, index) => {
                              if (skb.begrunnelse === '' || skb.begrunnelse === undefined) {
                                setFieldError(
                                  `suksesskriterieBegrunnelser[${index}]`,
                                  'Du må fylle ut dokumentasjonen'
                                )
                              }
                            })
                            await submitForm()
                            setSubmitClick(!submitClick)
                          }}
                        >
                          {/* Sett krav til ferdig utfylt og fortsett til neste krav */}
                          Ferdig utfylt
                        </Button>

                        {krav.status === EKravStatus.UTGAATT && (
                          <Button
                            className='mr-6'
                            type='button'
                            disabled={isSubmitting || disableEdit}
                            onClick={() => {
                              submitForm()
                            }}
                          >
                            Lagre endringer
                          </Button>
                        )}

                        {krav.status === EKravStatus.AKTIV && (
                          <div className='flex flex-row-reverse'>
                            <Button
                              className='mr-6'
                              type='button'
                              variant='secondary'
                              disabled={isSubmitting || disableEdit}
                              onClick={async () => {
                                if (env.isDev) {
                                  if (dirty) {
                                    if (
                                      values.status === EEtterlevelseStatus.FERDIG_DOKUMENTERT ||
                                      !isOppfylesSenere
                                    ) {
                                      await setFieldValue(
                                        'status',
                                        EEtterlevelseStatus.UNDER_REDIGERING
                                      )
                                    } else if (isOppfylesSenere) {
                                      await setFieldValue(
                                        'status',
                                        EEtterlevelseStatus.OPPFYLLES_SENERE
                                      )
                                    }
                                    submitForm()
                                  }
                                } else {
                                  if (
                                    values.status === EEtterlevelseStatus.FERDIG_DOKUMENTERT ||
                                    !isOppfylesSenere
                                  ) {
                                    await setFieldValue(
                                      'status',
                                      EEtterlevelseStatus.UNDER_REDIGERING
                                    )
                                  } else if (isOppfylesSenere) {
                                    await setFieldValue(
                                      'status',
                                      EEtterlevelseStatus.OPPFYLLES_SENERE
                                    )
                                  }
                                  submitForm()
                                }
                              }}
                            >
                              {/* Lagre og fortsett til neste krav */}
                              Lagre og fortsett senere
                            </Button>

                            <Button
                              className='mr-6'
                              disabled={disableEdit}
                              type='button'
                              variant='secondary'
                              onClick={() => {
                                if (!dirty) {
                                  setTimeout(
                                    () =>
                                      router.push(
                                        etterlevelseDokumentasjonIdUrl(
                                          etterlevelseDokumentasjon?.id
                                        )
                                      ),
                                    1
                                  )
                                } else {
                                  setIsAvbryModalOpen(true)
                                }

                                // original logic for buttons, uncommet and use code above to test new logic.
                                // close()
                              }}
                            >
                              Avbryt
                            </Button>
                          </div>
                        )}
                      </div>

                      <KravNavigationButtons
                        forrigeKravUrl={forrigeKravUrl}
                        nesteKravUrl={nesteKravUrl}
                        forrigeTema={forrigeTema}
                        nesteTema={nesteTema}
                        kravGrupper={kravGrupper}
                        currentKravNummer={krav.kravNummer}
                        currentKravVersjon={krav.kravVersjon}
                        etterlevelseDokumentasjonId={etterlevelseDokumentasjon?.id}
                        onNavigate={(url: string) => {
                          if (dirty) {
                            setPendingNavUrl(url)
                          } else {
                            router.push(url)
                          }
                        }}
                      />

                      {etterlevelse.changeStamp.lastModifiedDate &&
                        etterlevelse.changeStamp.lastModifiedBy && (
                          <div className='pb-6 flex justify-end w-full'>
                            <BodyShort>
                              Sist utfylt:{' '}
                              {moment(etterlevelse.changeStamp.lastModifiedDate).format('LL')} av{' '}
                              {etterlevelse.changeStamp.lastModifiedBy.split('-')[1]}
                            </BodyShort>
                          </div>
                        )}

                      <Modal
                        onClose={() => setPendingNavUrl(undefined)}
                        header={{
                          heading: 'Vil du lagre endringene dine før du går videre?',
                          closeButton: false,
                        }}
                        open={!!pendingNavUrl}
                      >
                        <Modal.Footer>
                          <Button
                            type='button'
                            disabled={isSubmitting}
                            onClick={async () => {
                              const url = pendingNavUrl
                              if (!url) return
                              await setFieldValue(
                                'status',
                                values.status === EEtterlevelseStatus.FERDIG_DOKUMENTERT ||
                                  !isOppfylesSenere
                                  ? EEtterlevelseStatus.UNDER_REDIGERING
                                  : EEtterlevelseStatus.OPPFYLLES_SENERE
                              )
                              const formErrors = await validateForm()
                              if (Object.keys(formErrors).length > 0) {
                                setPendingNavUrl(undefined)
                                setSubmitClick(!submitClick)
                                return
                              }
                              await submitForm()
                              bypassUnsavedGuard()
                              // Hard navigation skips the "changes saved" modal opened after submit
                              window.location.assign(url)
                            }}
                          >
                            Lagre og fortsett
                          </Button>
                          <Button
                            type='button'
                            variant='secondary'
                            onClick={() => {
                              const url = pendingNavUrl
                              setPendingNavUrl(undefined)
                              if (url) {
                                router.push(url)
                              }
                            }}
                          >
                            Fortsett uten å lagre
                          </Button>
                          <Button
                            type='button'
                            variant='tertiary'
                            onClick={() => setPendingNavUrl(undefined)}
                          >
                            Avbryt
                          </Button>
                        </Modal.Footer>
                      </Modal>

                      <Modal
                        onClose={() => setIsAvbryModalOpen(false)}
                        header={{ heading: 'Avbryt dokumentering' }}
                        open={isAvbrytModalOpen}
                      >
                        <Modal.Body>
                          Er du sikker på at du vil avbryte dokumentering? Endringer du har gjort
                          blir ikke lagret og du blir sendt til teamoversikten.
                        </Modal.Body>
                        <Modal.Footer>
                          <Button
                            onClick={async () => {
                              await resetForm({})
                              router.push(
                                `/dokumentasjon/${etterlevelse.etterlevelseDokumentasjonId}`
                              )
                            }}
                            type='button'
                          >
                            Ja, jeg vil avbryte
                          </Button>
                          <Button
                            onClick={() => {
                              setIsAvbryModalOpen(false)
                            }}
                            type='button'
                            variant='secondary'
                          >
                            Nei, jeg vil fortsette
                          </Button>
                        </Modal.Footer>
                      </Modal>
                    </div>
                  </div>
                </Form>
                <UnsavedChangesGuard
                  isDirty={dirty}
                  formRef={formRef}
                  navigateUrl={etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon?.id)}
                />
              </div>
            )}
            {isPreview && (
              <EtterlevelseViewFields
                etterlevelse={values}
                suksesskriterier={krav.suksesskriterier}
                forrigeSuksesskriterier={forrigeSuksesskriterier}
              />
            )}
          </div>
        )}
      </Formik>
    </div>
  )
}

export default EtterlevelseEditFields
