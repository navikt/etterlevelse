'use client'

import { useQuery } from '@apollo/client/react'
import { BodyLong, Button, FormSummary, Heading, Label, List, LocalAlert } from '@navikt/ds-react'
import { Formik } from 'formik'
import { useParams } from 'next/navigation'
import { RefObject, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  etterlevelseDokumentasjonMapToFormVal,
  getEtterlevelseDokumentasjon,
  godkjennEtterlevelseDokumentasjonOgArkiver,
  updateEtterlevelseDokumentasjon,
  useEtterlevelseDokumentasjon,
} from '@/api/etterlevelseDokumentasjon/etterlevelseDokumentasjonApi'
import { getAllKravPriorityList } from '@/api/kravPriorityList/kravPriorityListApi'
import { getMyP360User } from '@/api/p360/p360Api'
import {
  getPvkDokumentByEtterlevelseDokumentId,
  mapPvkDokumentToFormValue,
} from '@/api/pvkDokument/pvkDokumentApi'
import DataTextWrapper from '@/components/common/DataTextWrapper/DataTextWrapper'
import { CenteredLoader } from '@/components/common/centeredLoader/centeredLoader'
import { Form } from '@/components/common/form/Form'
import { Markdown } from '@/components/common/markdown/markdown'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { UnsavedChangesGuard } from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import { PageLayout } from '@/components/others/scaffold/scaffold'
import P360IngenBrukerAlert from '@/components/p360/p360IngenBrukerAlert'
import { IBreadCrumbPath, IPageResponse } from '@/constants/commonConstants'
import {
  EEtterlevelseStatus,
  ESuksesskriterieStatus,
} from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import {
  EEtterlevelseDokumentasjonStatus,
  IEtterlevelseDokumentasjon,
  IEtterlevelseDokumentasjonStats,
  IKravTilstandHistorikk,
} from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonConstants'
import { IPvkDokument } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import { EListName, TTemaCode } from '@/constants/kodeverk/kodeverkConstants'
import { IKravPriorityList } from '@/constants/krav/kravPriorityList/kravPriorityListConstants'
import { CodelistContext } from '@/provider/kodeverk/kodeverkProvider'
import { UserContext } from '@/provider/user/userProvider'
import { getEtterlevelseDokumentasjonStatsQuery } from '@/query/etterlevelseDokumentasjon/etterlevelseDokumentasjonQuery'
import { etterlevelseDokumentasjonIdUrl } from '@/routes/etterlevelseDokumentasjon/etterlevelseDokumentasjonRoutes'
import { dokumentasjonerBreadCrumbPath } from '@/util/breadCrumbPath/breadCrumbPath'
import { env } from '@/util/env/env'
import {
  filterEtterlevelseDokumentasjonStatsData,
  getKravForTema,
} from '@/util/etterlevelseDokumentasjon/etterlevelseDokumentasjonUtil'
import EtterlevelsesDokumentasjonGodkjenningsHistorikk from './common/etterlevelsesDokumentasjonGodkjenningsHistorikk'
import { GodkjenningAvRisikoeierKravFormSummary } from './common/godkjenningAvRisikoeierKravFormSummary'
import { GodkjenningAvRisikoeierPvkFormSummary } from './common/godkjenningAvRisikoeierPvkFormSummary'

const GodkjenningAvEtterlevelsesDokumentPage = () => {
  const params: Readonly<
    Partial<{
      etterlevelseDokumentasjonId?: string
    }>
  > = useParams<{ etterlevelseDokumentasjonId?: string }>()
  const codelist = useContext(CodelistContext)
  const user = useContext(UserContext)
  const temaListe: TTemaCode[] = codelist.utils.getCodes(EListName.TEMA) as TTemaCode[]

  const [
    etterlevelseDokumentasjon,
    setEtterlevelseDokumentasjon,
    isEtterlevelseDokumentasjonLoading,
  ] = useEtterlevelseDokumentasjon(params.etterlevelseDokumentasjonId)
  const [pvkDokument, setPvkDokument] = useState<IPvkDokument>(mapPvkDokumentToFormValue({}))
  const [allKravPriority, setAllKravPriority] = useState<IKravPriorityList[]>([])

  const variables: {
    etterlevelseDokumentasjonId: string | undefined
  } = { etterlevelseDokumentasjonId: params.etterlevelseDokumentasjonId }

  const { data: relevanteData, loading } = useQuery<{
    etterlevelseDokumentasjon: IPageResponse<{ stats: IEtterlevelseDokumentasjonStats }>
  }>(getEtterlevelseDokumentasjonStatsQuery, {
    variables,
    skip: !params.etterlevelseDokumentasjonId,
  })

  const [relevanteStats, utgaattStats] = filterEtterlevelseDokumentasjonStatsData(relevanteData)

  const breadcrumbPaths: IBreadCrumbPath[] = [
    dokumentasjonerBreadCrumbPath,
    {
      href: etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon?.id),
      pathName: `E${etterlevelseDokumentasjon?.etterlevelseNummer.toString()}.${etterlevelseDokumentasjon?.etterlevelseDokumentVersjon} ${etterlevelseDokumentasjon?.title}`,
    },
  ]

  const [saveSuccessfull, setSaveSuccessfull] = useState<boolean>(false)
  const formRef: RefObject<any> = useRef(undefined)
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [hasP360User, setHasP360User] = useState<boolean>(false)

  const hasAccess =
    etterlevelseDokumentasjon && etterlevelseDokumentasjon.risikoeiere.includes(user.getIdent())

  const kravTilstandsHistorikk: IKravTilstandHistorikk[] = useMemo(() => {
    const tilstandHistorikk: IKravTilstandHistorikk[] = []

    if (allKravPriority.length !== 0) {
      temaListe.map((tema) => {
        const relevantStatsKravnummer = relevanteStats.map((k) => k.kravNummer)

        const filteredUtgaatKrav = utgaattStats.filter(
          ({ kravNummer }) => !relevantStatsKravnummer.includes(kravNummer)
        )

        const kravliste = getKravForTema({
          tema,
          kravliste: [...relevanteStats, ...filteredUtgaatKrav],
          allKravPriority,
          codelist,
        })

        const utfylteKrav = kravliste.filter(
          (krav) =>
            krav.etterlevelseStatus === EEtterlevelseStatus.FERDIG_DOKUMENTERT ||
            krav.etterlevelseStatus === EEtterlevelseStatus.IKKE_RELEVANT_FERDIG_DOKUMENTERT
        )

        const underArbeidKrav = kravliste.filter(
          (krav) =>
            krav.etterlevelseStatus === EEtterlevelseStatus.UNDER_REDIGERING ||
            krav.etterlevelseStatus === EEtterlevelseStatus.FERDIG
        )

        const underArbeidKriterie = []
        const oppfyltKriterie = []
        const ikkeOppfyltKriterie = []
        const ikkeRelevantKriteri = []

        kravliste.forEach((krav) => {
          if (
            krav.etterlevelseId !== null &&
            krav.etterlevelseSuksesskriterieBegrunnelser !== undefined &&
            krav.etterlevelseSuksesskriterieBegrunnelser.length !== 0
          ) {
            underArbeidKriterie.push(
              ...krav.etterlevelseSuksesskriterieBegrunnelser.filter(
                (begrunnelse) =>
                  begrunnelse.suksesskriterieStatus === ESuksesskriterieStatus.UNDER_ARBEID
              )
            )

            oppfyltKriterie.push(
              ...krav.etterlevelseSuksesskriterieBegrunnelser.filter(
                (begrunnelse) =>
                  begrunnelse.suksesskriterieStatus === ESuksesskriterieStatus.OPPFYLT
              )
            )

            ikkeOppfyltKriterie.push(
              ...krav.etterlevelseSuksesskriterieBegrunnelser.filter(
                (begrunnelse) =>
                  begrunnelse.suksesskriterieStatus === ESuksesskriterieStatus.IKKE_OPPFYLT
              )
            )

            ikkeRelevantKriteri.push(
              ...krav.etterlevelseSuksesskriterieBegrunnelser.filter(
                (begrunnelse) =>
                  begrunnelse.suksesskriterieStatus === ESuksesskriterieStatus.IKKE_RELEVANT
              )
            )
          }
        })

        tilstandHistorikk.push({
          tema: tema.shortName,
          antallKravUnderArbeid: underArbeidKrav.length,
          antallKravFerdigUtfylt: utfylteKrav.length,
          antallSuksesskriterieUnderArbeid: underArbeidKriterie.length,
          antallSuksesskriterieOppfylt: oppfyltKriterie.length,
          antallSuksesskriterieIkkeOppfylt: ikkeOppfyltKriterie.length,
          antallSuksesskriterieIkkeRelevant: ikkeRelevantKriteri.length,
        })
      })
    }
    return tilstandHistorikk
  }, [allKravPriority, temaListe, relevanteStats, utgaattStats, codelist])

  const submit = async (submitValues: IEtterlevelseDokumentasjon) => {
    await getEtterlevelseDokumentasjon(submitValues.id).then(async (response) => {
      const updatedEtterlevelseDokumentasjon = { ...response }
      updatedEtterlevelseDokumentasjon.status = submitValues.status
      updatedEtterlevelseDokumentasjon.meldingRisikoeierTilEtterleveler =
        submitValues.meldingRisikoeierTilEtterleveler

      if (
        response.status === EEtterlevelseDokumentasjonStatus.SENDT_TIL_GODKJENNING_TIL_RISIKOEIER
      ) {
        if (
          submitValues.status ===
          EEtterlevelseDokumentasjonStatus.SENDT_TIL_GODKJENNING_TIL_RISIKOEIER
        ) {
          await updateEtterlevelseDokumentasjon(updatedEtterlevelseDokumentasjon).then((resp) => {
            setEtterlevelseDokumentasjon(resp)
            setSaveSuccessfull(true)
          })
        } else {
          setIsSubmitting(true)
          await godkjennEtterlevelseDokumentasjonOgArkiver(
            updatedEtterlevelseDokumentasjon,
            kravTilstandsHistorikk,
            true
          )
            .then((resp) => {
              setEtterlevelseDokumentasjon(resp)
              setSaveSuccessfull(true)
            })
            .catch((error) => {
              setErrorMessage(`Godkjenning og arkivering feilet: ${error.message}`)
            })
            .finally(() => {
              setIsSubmitting(false)
            })
        }
      } else {
        setErrorMessage(`Kan ikke endre godkjenning siden statusen er ${response.status}.`)
      }
    })
  }

  useEffect(() => {
    ;(async () => {
      if (!!etterlevelseDokumentasjon) {
        await getPvkDokumentByEtterlevelseDokumentId(etterlevelseDokumentasjon.id).then(
          setPvkDokument
        )
      }
    })()
  }, [etterlevelseDokumentasjon])

  useEffect(() => {
    ;(async () => {
      await getAllKravPriorityList().then((priority) => setAllKravPriority(priority))
      await getMyP360User().then((response) => {
        if (response.Successful && response.Users.length !== 0 && response.Users[0].IsActive) {
          setHasP360User(true)
        } else {
          setHasP360User(false)
        }
      })
    })()
  }, [])

  return (
    <PageLayout
      pageTitle='Godkjenn etterlevelsesdokument'
      currentPage='Godkjenn etterlevelsesdokument'
      breadcrumbPaths={breadcrumbPaths}
    >
      {isEtterlevelseDokumentasjonLoading && loading && <CenteredLoader />}
      {!isEtterlevelseDokumentasjonLoading && !loading && etterlevelseDokumentasjon && (
        <div className='max-w-[75ch]'>
          <Heading level='1' size='large' className='mb-10'>
            Godkjenn etterlevelsesdokument
          </Heading>

          {etterlevelseDokumentasjon.etterlevelseDokumentVersjon > 1 && (
            <EtterlevelsesDokumentasjonGodkjenningsHistorikk
              etterlevelseDokumentasjon={etterlevelseDokumentasjon}
            />
          )}

          <FormSummary>
            <FormSummary.Header>
              <Heading level='2' size='small'>
                Oversikt over etterlevelsen
              </Heading>
            </FormSummary.Header>
            <FormSummary.Answers>
              {allKravPriority.length !== 0 &&
                kravTilstandsHistorikk.map((kravHistorikk, index) => {
                  return (
                    <GodkjenningAvRisikoeierKravFormSummary
                      key={`krav_historikk_${index}`}
                      kravHistorikk={kravHistorikk}
                      etterlevelseDokumentasjon={etterlevelseDokumentasjon}
                      index={index}
                    />
                  )
                })}

              <GodkjenningAvRisikoeierPvkFormSummary pvkDokument={pvkDokument} />
            </FormSummary.Answers>
          </FormSummary>

          <div className='mt-7 mb-9'>
            <Heading level='3' size='xsmall' className='mb-5'>
              Etterleverens notat til risikoeier
            </Heading>
            <DataTextWrapper>
              {!['', null, undefined].includes(
                etterlevelseDokumentasjon.meldingEtterlevelerTilRisikoeier
              ) && <Markdown source={etterlevelseDokumentasjon.meldingEtterlevelerTilRisikoeier} />}
              {['', null, undefined].includes(
                etterlevelseDokumentasjon.meldingEtterlevelerTilRisikoeier
              ) && <BodyLong>Det er ikke lagt til en oppsummering.</BodyLong>}
            </DataTextWrapper>
          </div>

          <div className='mt-7 mb-9'>
            <Heading level='2' size='small' className='mb-5'>
              Godkjenn etterlevelsesdokument
            </Heading>

            <BodyLong>
              Det er bedt om risikoeiers godkjenning av denne etterlevelsesdokumentasjonen. Dersom
              du godkjenner vil følgende inngå i godkjenningen:
            </BodyLong>

            <List as='ul' className='my-7'>
              <List.Item>
                Dokumentasjon av alle etterlevelseskrav som er en del av etterlevelsesdokumentet på
                godkjenningstidspunktet. Dette gjelder også etterlevelseskrav som ikke er
                ferdigstilt.
              </List.Item>
              <List.Item>
                Svar på om det er nødvendig å gjennomføre PVK. Dette gjelder kun hvis det er huket
                av under Dokumentegenskaper for at personopplysninger behandles.
              </List.Item>

              <BodyLong>
                Det er kun etterlevelsesdokumentet som godkjennes og arkiveres i Public 360. Dersom
                det finnes et PVK-dokument, vil dette ikke være en del av denne godkjenningen.
              </BodyLong>
            </List>
          </div>

          {hasAccess &&
            etterlevelseDokumentasjon.status ===
              EEtterlevelseDokumentasjonStatus.SENDT_TIL_GODKJENNING_TIL_RISIKOEIER && (
              <Formik
                validateOnChange={false}
                validateOnBlur={false}
                initialValues={etterlevelseDokumentasjonMapToFormVal(etterlevelseDokumentasjon)}
                onSubmit={submit}
                innerRef={formRef}
              >
                {({ submitForm, setFieldValue, dirty }) => (
                  <>
                    <Form>
                      <div className='mt-3 max-w-[75ch]'>
                        <TextAreaField
                          rows={5}
                          height='12.5rem'
                          noPlaceholder
                          label='Risikoeiers begrunnelse for godkjenningen'
                          name='meldingRisikoeierTilEtterleveler'
                          markdown
                        />
                      </div>

                      {etterlevelseDokumentasjon.risikoeiere.length > 0 && (
                        <div>
                          {saveSuccessfull && (
                            <div className='my-5'>
                              <LocalAlert
                                size='small'
                                status='success'
                                role='region'
                                aria-label='Lagringsstatus'
                              >
                                <LocalAlert.Header>
                                  <LocalAlert.Title>Lagring vellykket</LocalAlert.Title>
                                  <LocalAlert.CloseButton
                                    onClick={() => setSaveSuccessfull(false)}
                                  />
                                </LocalAlert.Header>
                              </LocalAlert>
                            </div>
                          )}

                          {errorMessage !== '' && (
                            <div className='my-5'>
                              <LocalAlert
                                size='small'
                                status='error'
                                role='region'
                                aria-label='Feil ved godkjenning'
                              >
                                <LocalAlert.Header>
                                  <LocalAlert.Title>{errorMessage}</LocalAlert.Title>
                                  <LocalAlert.CloseButton onClick={() => setErrorMessage('')} />
                                </LocalAlert.Header>
                              </LocalAlert>
                            </div>
                          )}

                          {!hasP360User && <P360IngenBrukerAlert />}

                          <div className='flex items-center mt-5 gap-2'>
                            <Button
                              type='button'
                              variant='secondary'
                              onClick={async () => {
                                await setFieldValue(
                                  'status',
                                  EEtterlevelseDokumentasjonStatus.SENDT_TIL_GODKJENNING_TIL_RISIKOEIER
                                )
                                await submitForm()
                              }}
                            >
                              Lagre og fortsett senere
                            </Button>

                            {(hasP360User || env.isDev) && (
                              <Button
                                type='button'
                                variant='primary'
                                loading={isSubmitting}
                                onClick={async () => {
                                  await setFieldValue(
                                    'status',
                                    EEtterlevelseDokumentasjonStatus.GODKJENT_AV_RISIKOEIER
                                  )
                                  await submitForm()
                                }}
                              >
                                Godkjenn og arkiver i Public360
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </Form>
                    <UnsavedChangesGuard
                      isDirty={dirty}
                      formRef={formRef}
                      navigateUrl={etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon?.id)}
                    />
                  </>
                )}
              </Formik>
            )}

          {(!hasAccess ||
            [
              EEtterlevelseDokumentasjonStatus.UNDER_ARBEID,
              EEtterlevelseDokumentasjonStatus.GODKJENT_AV_RISIKOEIER,
            ].includes(etterlevelseDokumentasjon.status)) && (
            <div className='mt-7 mb-5 max-w-[75ch]'>
              {etterlevelseDokumentasjon.status ===
                EEtterlevelseDokumentasjonStatus.GODKJENT_AV_RISIKOEIER && (
                <div>
                  <Label>Risikoeiers begrunnelse for godkjenningen</Label>
                  <DataTextWrapper>
                    {etterlevelseDokumentasjon &&
                      !['', null, undefined].includes(
                        etterlevelseDokumentasjon.meldingEtterlevelerTilRisikoeier
                      ) && (
                        <Markdown
                          source={etterlevelseDokumentasjon.meldingEtterlevelerTilRisikoeier}
                        />
                      )}

                    {!etterlevelseDokumentasjon ||
                      (etterlevelseDokumentasjon &&
                        ['', null, undefined].includes(
                          etterlevelseDokumentasjon.meldingEtterlevelerTilRisikoeier
                        ) && <BodyLong>Det er ikke lagt til begrunnelse.</BodyLong>)}
                  </DataTextWrapper>

                  {saveSuccessfull && (
                    <div className='my-5'>
                      <LocalAlert
                        size='small'
                        status='success'
                        role='region'
                        aria-label='Godkjenningsstatus'
                      >
                        <LocalAlert.Header>
                          <LocalAlert.Title>Godkjent og arkivert i Public 360</LocalAlert.Title>
                          <LocalAlert.CloseButton onClick={() => setSaveSuccessfull(false)} />
                        </LocalAlert.Header>
                      </LocalAlert>
                    </div>
                  )}
                </div>
              )}

              {etterlevelseDokumentasjon.status ===
                EEtterlevelseDokumentasjonStatus.UNDER_ARBEID && (
                <div>
                  <BodyLong>Etterlevelsesdokumentet er ikke sendt til godkjenning ennå.</BodyLong>
                </div>
              )}
            </div>
          )}
          <div role='status' aria-atomic='true' className='sr-only'>
            {hasAccess &&
              etterlevelseDokumentasjon.status ===
                EEtterlevelseDokumentasjonStatus.SENDT_TIL_GODKJENNING_TIL_RISIKOEIER &&
              etterlevelseDokumentasjon.risikoeiere.length > 0 &&
              saveSuccessfull &&
              'Lagring vellykket'}
          </div>
          <div role='status' aria-atomic='true' className='sr-only'>
            {etterlevelseDokumentasjon.status ===
              EEtterlevelseDokumentasjonStatus.GODKJENT_AV_RISIKOEIER &&
              saveSuccessfull &&
              'Godkjent og arkivert i Public 360'}
          </div>
          <div role='alert' aria-atomic='true' className='sr-only'>
            {hasAccess &&
              etterlevelseDokumentasjon.status ===
                EEtterlevelseDokumentasjonStatus.SENDT_TIL_GODKJENNING_TIL_RISIKOEIER &&
              etterlevelseDokumentasjon.risikoeiere.length > 0 &&
              errorMessage}
          </div>
        </div>
      )}
    </PageLayout>
  )
}

export default GodkjenningAvEtterlevelsesDokumentPage
