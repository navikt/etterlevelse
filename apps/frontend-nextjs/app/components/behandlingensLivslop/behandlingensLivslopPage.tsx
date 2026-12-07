'use client'

import { ChevronLeftIcon, ChevronRightIcon } from '@navikt/aksel-icons'
import {
  BodyShort,
  Button,
  ErrorSummary,
  FileRejected,
  Heading,
  Loader,
  LocalAlert,
} from '@navikt/ds-react'
import { Formik, validateYupSchema, yupToFormErrors } from 'formik'
import _ from 'lodash'
import { useParams, useRouter } from 'next/navigation'
import { RefObject, useContext, useEffect, useRef, useState } from 'react'
import { useBehandlingensArtOgOmfang } from '@/api/behandlingensArtOgOmfang/behandlingensArtOgOmfangApi'
import {
  createBehandlingensLivslop,
  getBehandlingensLivslopByEtterlevelseDokumentId,
  mapBehandlingensLivslopRequestToFormValue,
  updateBehandlingensLivslop,
  useBehandlingensLivslop,
} from '@/api/behandlingensLivslop/behandlingensLivslopApi'
import { useEtterlevelseDokumentasjon } from '@/api/etterlevelseDokumentasjon/etterlevelseDokumentasjonApi'
import { getPvkDokumentByEtterlevelseDokumentId } from '@/api/pvkDokument/pvkDokumentApi'
import { Form } from '@/components/common/form/Form'
import { IBehandlingensLivslopRequest } from '@/constants/behandlingensLivslop/behandlingensLivslop'
import { IBreadCrumbPath } from '@/constants/commonConstants'
import { IBehandlingensLivslop } from '@/constants/etterlevelseDokumentasjon/behandlingensLivslop/behandlingensLivslopConstants'
import {
  EPvkDokumentStatus,
  IPvkDokument,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import { UserContext } from '@/provider/user/userProvider'
import {
  dokumentasjonUrl,
  etterlevelseDokumentasjonIdUrl,
} from '@/routes/etterlevelseDokumentasjon/etterlevelseDokumentasjonRoutes'
import { pvkDokumentasjonBehandlingsenArtOgOmfangUrl } from '@/routes/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensvurderingRoutes'
import { dokumentasjonerBreadCrumbPath } from '@/util/breadCrumbPath/breadCrumbPath'
import { isReadOnlyPvkStatus } from '@/util/etterlevelseDokumentasjon/pvkDokument/pvkDokumentUtils'
import ForbiddenAlert from '../common/forbiddenAlert'
import { TextAreaField } from '../common/textAreaField/textAreaField'
import {
  UnsavedChangesGuard,
  bypassUnsavedGuard,
} from '../common/unsavedChangesGuard/unsavedChangesGuard'
import UnsavedModalAlert from '../common/unsavedModalAlert/unsavedModalAlert'
import {
  ContentLayout,
  MainPanelLayout,
  SidePanelLayout,
  StickyFooterButtonLayout,
} from '../others/layout/content/content'
import { PageLayout } from '../others/scaffold/scaffold'
import AlertPvoUnderArbeidModal from '../pvoTilbakemelding/common/alertPvoUnderArbeidModal'
import BehandlingensLivslopReadOnlyPage from './behandlingensLivslopReadOnlyPage'
import BehandlingensLivslopReadOnlyContent from './content/behandlingensLivslopReadOnlyContent'
import BehandlingensLivslopTextContent from './content/behandlingensLivslopTextContent'
import CustomFileUpload from './fileUpload/customFileUpload'
import behandlingensLivslopSchema from './form/behandlingensLivslopSchema'
import BehandlingensLivsLopSidePanel from './sidePanel/BehandlingensLivsLopSidePanel'

const BehandlingensLivslopPage = () => {
  const params: Readonly<
    Partial<{
      etterlevelseDokumentasjonId?: string
      behandlingensLivslopId?: string
    }>
  > = useParams<{ etterlevelseDokumentasjonId?: string; behandlingensLivslopId?: string }>()
  const [etterlevelseDokumentasjon, , isEtterlevelseDokumentasjonLoading] =
    useEtterlevelseDokumentasjon(params.etterlevelseDokumentasjonId)
  const [behandlingsLivslop, setBehandlingesLivslop, isBehandlingensLivslopLoading] =
    useBehandlingensLivslop(params.behandlingensLivslopId, params.etterlevelseDokumentasjonId)
  const [artOgOmfang] = useBehandlingensArtOgOmfang(params.etterlevelseDokumentasjonId)

  const [pvkDokument, setPvkDokument] = useState<IPvkDokument>()
  const [filesToUpload, setFilesToUpload] = useState<File[]>([])
  const [rejectedFiles, setRejectedFiles] = useState<FileRejected[]>([])
  const [submitClick] = useState<boolean>(false)
  const [isPvoAlertModalOpen, setIsPvoAlertModalOpen] = useState<boolean>(false)
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState<boolean>(false)
  const [urlToNavigate, setUrlToNavigate] = useState<string>('')
  const [savedSuccessful, setSavedSuccessful] = useState<boolean>(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const formRef: RefObject<any> = useRef(undefined)

  const isLoading = isEtterlevelseDokumentasjonLoading || isBehandlingensLivslopLoading

  const router = useRouter()
  const user = useContext(UserContext)
  const breadcrumbPaths: IBreadCrumbPath[] = [
    dokumentasjonerBreadCrumbPath,
    {
      href: etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon?.id),
      pathName:
        'E' +
        etterlevelseDokumentasjon?.etterlevelseNummer.toString() +
        '.' +
        etterlevelseDokumentasjon?.etterlevelseDokumentVersjon +
        ' ' +
        etterlevelseDokumentasjon?.title,
    },
  ]

  useEffect(() => {
    if (etterlevelseDokumentasjon) {
      getPvkDokumentByEtterlevelseDokumentId(etterlevelseDokumentasjon.id)
        .then((response) => {
          if (response) {
            setPvkDokument(response)
          }
        })
        .catch(() => undefined)
    }
  }, [etterlevelseDokumentasjon])

  useEffect(() => {
    if (!_.isEmpty(formRef?.current?.errors) && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [submitClick])

  const submit = async (behandlingensLivslop: any) => {
    if (etterlevelseDokumentasjon) {
      const mutatedBehandlingensLivslop = {
        ...behandlingensLivslop,
        filer: filesToUpload,
        etterlevelseDokumentasjonId: etterlevelseDokumentasjon.id,
      } as IBehandlingensLivslopRequest

      //double check if behandlingslivslop already exist before submitting
      let existingBehandlingsLivslopId = ''
      const existingBehandlingensLivsLop = await getBehandlingensLivslopByEtterlevelseDokumentId(
        etterlevelseDokumentasjon.id
      ).catch(() => undefined)

      if (existingBehandlingensLivsLop) {
        existingBehandlingsLivslopId = existingBehandlingensLivsLop.id
        mutatedBehandlingensLivslop.id = existingBehandlingensLivsLop.id
      }

      let pvkStatus = ''
      await getPvkDokumentByEtterlevelseDokumentId(etterlevelseDokumentasjon.id)
        .then((response) => {
          pvkStatus = response.status
        })
        .catch(() => undefined)

      if (isReadOnlyPvkStatus(pvkStatus as EPvkDokumentStatus)) {
        setIsPvoAlertModalOpen(true)
      } else {
        if (behandlingensLivslop.id || existingBehandlingsLivslopId) {
          await updateBehandlingensLivslop(mutatedBehandlingensLivslop).then(async (response) => {
            setBehandlingesLivslop(response)
            await formRef.current.resetForm({
              values: mapBehandlingensLivslopRequestToFormValue(response),
            })
            setSavedSuccessful(true)
          })
        } else {
          await createBehandlingensLivslop(mutatedBehandlingensLivslop).then(async (response) => {
            setBehandlingesLivslop(response)

            window.history.pushState(
              { savedAlert: true, pvkDokument: response },
              '',
              `${dokumentasjonUrl}/${response.etterlevelseDokumentasjonId}/behandlingens-livslop/${response.id}`
            )

            await formRef.current.resetForm({
              values: mapBehandlingensLivslopRequestToFormValue(response),
            })
            setSavedSuccessful(true)
          })
        }
      }
    }
  }

  if (pvkDokument && pvkDokument.status === EPvkDokumentStatus.GODKJENT_AV_RISIKOEIER) {
    return <BehandlingensLivslopReadOnlyPage editorMode={true} />
  }

  return (
    <PageLayout
      pageTitle='Behandlingens livsløp'
      currentPage='Behandlingens livsløp'
      breadcrumbPaths={breadcrumbPaths}
    >
      <Heading level='1' size='medium' className='mb-5'>
        Behandlingens livsløp
      </Heading>

      {isLoading && (
        <div className='flex w-full justify-center'>
          <Loader size='3xlarge' title='Venter...' />
        </div>
      )}

      {!isLoading &&
        etterlevelseDokumentasjon &&
        behandlingsLivslop &&
        !etterlevelseDokumentasjon.hasCurrentUserAccess &&
        !etterlevelseDokumentasjon.risikoeiere.includes(user.getIdent()) &&
        !user.isAdmin() &&
        !user.isPersonvernombud() && <ForbiddenAlert />}

      {!isLoading &&
        etterlevelseDokumentasjon &&
        behandlingsLivslop &&
        (etterlevelseDokumentasjon.hasCurrentUserAccess ||
          etterlevelseDokumentasjon.risikoeiere.includes(user.getIdent()) ||
          user.isAdmin() ||
          user.isPersonvernombud()) && (
          <ContentLayout>
            <MainPanelLayout hasSidePanel>
              {((pvkDokument &&
                !isReadOnlyPvkStatus(pvkDokument.status) &&
                (user.isAdmin() || etterlevelseDokumentasjon.hasCurrentUserAccess)) ||
                !pvkDokument) && (
                <div>
                  <Formik
                    validateOnBlur={false}
                    validateOnChange={false}
                    onSubmit={async (values: IBehandlingensLivslopRequest) => {
                      await submit(values)
                    }}
                    initialValues={mapBehandlingensLivslopRequestToFormValue(
                      behandlingsLivslop as IBehandlingensLivslop
                    )}
                    validate={() => {
                      try {
                        validateYupSchema(
                          { rejectedFiles: rejectedFiles },
                          behandlingensLivslopSchema(),
                          true
                        )
                      } catch (error) {
                        return yupToFormErrors(error)
                      }
                    }}
                    innerRef={formRef}
                  >
                    {({ submitForm, initialValues, errors, isSubmitting, dirty }) => (
                      <>
                        <Form>
                          <div>
                            <BehandlingensLivslopTextContent />

                            <BodyShort className='mb-3 mt-8'>
                              Dere kan velge å lage og laste opp flere tegninger hvis det gir bedre
                              oversikt.
                            </BodyShort>

                            <CustomFileUpload
                              initialValues={initialValues.filer}
                              rejectedFiles={rejectedFiles}
                              setRejectedFiles={setRejectedFiles}
                              setFilesToUpload={setFilesToUpload}
                            />

                            <div className='mt-8'>
                              <TextAreaField
                                markdown
                                noPlaceholder
                                label='Legg eventuelt inn en beskrivelse av behandlingens livsløp'
                                name='beskrivelse'
                                height='5.75rem'
                              />
                            </div>

                            {!_.isEmpty(errors) && rejectedFiles.length > 0 && (
                              <ErrorSummary className='mt-3' ref={errorSummaryRef}>
                                <ErrorSummary.Item href={'#vedleggMedFeil'}>
                                  Vedlegg med feil
                                </ErrorSummary.Item>
                              </ErrorSummary>
                            )}

                            {savedSuccessful && !dirty && (
                              <div className='mt-5'>
                                <LocalAlert
                                  status='success'
                                  role='region'
                                  aria-label='Lagringsstatus'
                                >
                                  <LocalAlert.Header>
                                    <LocalAlert.Title>Lagring vellykket</LocalAlert.Title>
                                    <LocalAlert.CloseButton
                                      onClick={() => setSavedSuccessful(false)}
                                    />
                                  </LocalAlert.Header>
                                </LocalAlert>
                              </div>
                            )}

                            <div role='status' aria-atomic='true' className='sr-only'>
                              {savedSuccessful && !dirty && 'Lagring vellykket'}
                            </div>

                            {!isSubmitting && (
                              <div className='flex gap-2 mt-5 lg:flex-row flex-col'>
                                <Button
                                  type='button'
                                  onClick={async () => {
                                    await submitForm()
                                  }}
                                >
                                  Lagre
                                </Button>

                                <Button
                                  type='button'
                                  variant='tertiary'
                                  onClick={() => {
                                    bypassUnsavedGuard()
                                    window.location.reload()
                                  }}
                                >
                                  Forkast tekstendringer
                                </Button>
                              </div>
                            )}

                            {isSubmitting && (
                              <div className='flex mt-5 justify-center items-center'>
                                <Loader size='large' />
                              </div>
                            )}
                          </div>
                        </Form>
                        <UnsavedChangesGuard
                          isDirty={dirty}
                          formRef={formRef}
                          navigateUrl={etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon.id)}
                        />
                      </>
                    )}
                  </Formik>
                  {pvkDokument && (
                    <AlertPvoUnderArbeidModal
                      isOpen={isPvoAlertModalOpen}
                      onClose={() => {
                        setIsPvoAlertModalOpen(false)
                      }}
                      pvkDokumentId={pvkDokument.id}
                    />
                  )}
                  <StickyFooterButtonLayout>
                    <Button
                      icon={<ChevronLeftIcon aria-hidden />}
                      iconPosition='left'
                      type='button'
                      variant='tertiary'
                      onClick={() => {
                        if (formRef.current.dirty) {
                          setIsUnsavedModalOpen(true)
                          setUrlToNavigate(
                            etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon.id)
                          )
                        } else {
                          router.push(etterlevelseDokumentasjonIdUrl(etterlevelseDokumentasjon.id))
                        }
                      }}
                    >
                      Gå til Temaoversikt
                    </Button>
                    {etterlevelseDokumentasjon.relevantFor.some(
                      (relevans) => relevans.code === 'PERSONOPPLYSNINGER'
                    ) && (
                      <Button
                        icon={<ChevronRightIcon aria-hidden />}
                        iconPosition='right'
                        type='button'
                        variant={'tertiary'}
                        onClick={() => {
                          const artOgOmfangUrl = pvkDokumentasjonBehandlingsenArtOgOmfangUrl(
                            etterlevelseDokumentasjon.id,
                            artOgOmfang.id || 'ny'
                          )
                          if (formRef.current.dirty) {
                            setIsUnsavedModalOpen(true)
                            setUrlToNavigate(artOgOmfangUrl)
                          } else {
                            router.push(artOgOmfangUrl)
                          }
                        }}
                      >
                        Behandlingens art og omfang
                      </Button>
                    )}
                  </StickyFooterButtonLayout>
                </div>
              )}

              <UnsavedModalAlert
                isOpen={isUnsavedModalOpen}
                setIsOpen={setIsUnsavedModalOpen}
                urlToNavigate={urlToNavigate}
                formRef={formRef}
              />

              {((pvkDokument && isReadOnlyPvkStatus(pvkDokument.status)) ||
                ((user.isPersonvernombud() ||
                  etterlevelseDokumentasjon.risikoeiere.includes(user.getIdent())) &&
                  !user.isAdmin())) && (
                <BehandlingensLivslopReadOnlyContent
                  etterlevelseDokumentasjon={etterlevelseDokumentasjon}
                  behandlingensLivslop={mapBehandlingensLivslopRequestToFormValue(
                    behandlingsLivslop
                  )}
                  noSidePanelContent
                  noHeader
                />
              )}
            </MainPanelLayout>

            {/* right side */}
            {etterlevelseDokumentasjon && (
              <SidePanelLayout>
                <BehandlingensLivsLopSidePanel
                  etterlevelseDokumentasjon={etterlevelseDokumentasjon}
                />
              </SidePanelLayout>
            )}
          </ContentLayout>
        )}
    </PageLayout>
  )
}

export default BehandlingensLivslopPage
