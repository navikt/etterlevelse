'use client'

import {
  BodyShort,
  Button,
  ErrorSummary,
  FileRejected,
  Heading,
  Loader,
  LocalAlert,
} from '@navikt/ds-react'
import { AxiosError } from 'axios'
import { Formik, validateYupSchema, yupToFormErrors } from 'formik'
import _ from 'lodash'
import moment from 'moment'
import {
  FunctionComponent,
  RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  createBehandlingensLivslop,
  getBehandlingensLivslopByEtterlevelseDokumentId,
  mapBehandlingensLivslopRequestToFormValue,
  mapBehandlingensLivslopToFormValue,
  updateBehandlingensLivslop,
} from '@/api/behandlingensLivslop/behandlingensLivslopApi'
import { getPvkDokumentByEtterlevelseDokumentId } from '@/api/pvkDokument/pvkDokumentApi'
import BehandlingensLivslopReadOnlyContent from '@/components/behandlingensLivslop/content/behandlingensLivslopReadOnlyContent'
import BehandlingensLivslopTextContent from '@/components/behandlingensLivslop/content/behandlingensLivslopTextContent'
import CustomFileUpload from '@/components/behandlingensLivslop/fileUpload/customFileUpload'
import behandlingensLivslopSchema from '@/components/behandlingensLivslop/form/behandlingensLivslopSchema'
import BehandlingensLivsLopSidePanel from '@/components/behandlingensLivslop/sidePanel/BehandlingensLivsLopSidePanel'
import { CenteredLoader } from '@/components/common/centeredLoader/centeredLoader'
import { Form } from '@/components/common/form/Form'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { bypassUnsavedGuard } from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import { ContentLayout } from '@/components/others/layout/content/content'
import AlertPvoUnderArbeidModal from '@/components/pvoTilbakemelding/common/alertPvoUnderArbeidModal'
import PvoTilbakemeldingsHistorikk from '@/components/pvoTilbakemelding/common/tilbakemeldingsHistorikk/pvoTilbakemeldingsHistorikk'
import { PvoTilbakemeldingReadOnly } from '@/components/pvoTilbakemelding/readOnly/pvoTilbakemeldingReadOnly'
import { IBehandlingensLivslopRequest } from '@/constants/behandlingensLivslop/behandlingensLivslop'
import { IBehandlingensLivslop } from '@/constants/etterlevelseDokumentasjon/behandlingensLivslop/behandlingensLivslopConstants'
import { TEtterlevelseDokumentasjonQL } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonConstants'
import {
  EPvkDokumentStatus,
  IPvkDokument,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import {
  EPvoTilbakemeldingStatus,
  IPvoTilbakemelding,
  IVurdering,
} from '@/constants/pvoTilbakemelding/pvoTilbakemeldingConstants'
import { UserContext } from '@/provider/user/userProvider'
import { isReadOnlyPvkStatus } from '@/util/etterlevelseDokumentasjon/pvkDokument/pvkDokumentUtils'
import InfoChangesMadeAfterApproval from '../../common/infoChangesMadeAfterApproval'
import { PvkSidePanelWrapper } from '../../common/pvkSidePanelWrapper'
import FormButtons from '../../edit/formButtons'

type TProps = {
  etterlevelseDokumentasjon: TEtterlevelseDokumentasjonQL
  pvkDokument: IPvkDokument
  activeStep: number
  setActiveStep: (step: number) => void
  setSelectedStep: (step: number) => void
  formRef: RefObject<any>
  pvoTilbakemelding?: IPvoTilbakemelding
  relevantVurdering?: IVurdering
}

const BehandlingensLivslopView: FunctionComponent<TProps> = ({
  etterlevelseDokumentasjon,
  pvkDokument,
  activeStep,
  setActiveStep,
  setSelectedStep,
  formRef,
  pvoTilbakemelding,
  relevantVurdering,
}) => {
  const user = useContext(UserContext)
  const [behandlingensLivslop, setBehandlingensLivslop] = useState<IBehandlingensLivslop>()
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [filesToUpload, setFilesToUpload] = useState<File[]>([])
  const [rejectedFiles, setRejectedFiles] = useState<FileRejected[]>([])
  const [submitClick, setSubmitClick] = useState<boolean>(false)
  const [isPvoAlertModalOpen, setIsPvoAlertModalOpen] = useState<boolean>(false)
  const [savedSuccessful, setSavedSuccessful] = useState<boolean>(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  const hasPvoComment = !!(
    pvoTilbakemelding &&
    pvoTilbakemelding.status === EPvoTilbakemeldingStatus.FERDIG &&
    relevantVurdering
  )

  const isChangesMadeSinceLastApproval = useMemo(() => {
    if (
      pvkDokument.status !== EPvkDokumentStatus.TRENGER_GODKJENNING ||
      !pvkDokument.godkjentAvRisikoeierDato ||
      !behandlingensLivslop?.changeStamp?.lastModifiedDate
    ) {
      return false
    }
    return moment(behandlingensLivslop.changeStamp.lastModifiedDate).isAfter(
      pvkDokument.godkjentAvRisikoeierDato
    )
  }, [behandlingensLivslop, pvkDokument])

  useEffect(() => {
    ;(async () => {
      if (etterlevelseDokumentasjon && etterlevelseDokumentasjon.id) {
        setIsLoading(true)
        await getBehandlingensLivslopByEtterlevelseDokumentId(etterlevelseDokumentasjon.id)
          .then((response: IBehandlingensLivslop) => {
            setBehandlingensLivslop(response)
          })
          .catch((error: AxiosError) => {
            if (error.status === 404) {
              setBehandlingensLivslop(mapBehandlingensLivslopToFormValue({}))
            } else {
              console.debug(error)
            }
          })
          .finally(() => setIsLoading(false))
      }
    })()
  }, [etterlevelseDokumentasjon])

  useEffect(() => {
    if (!_.isEmpty(formRef?.current?.errors) && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [submitClick])

  const submit = async (submitedValues: any): Promise<void> => {
    setSavedSuccessful(false)
    if (etterlevelseDokumentasjon) {
      const mutatedBehandlingensLivslop = {
        ...submitedValues,
        filer: filesToUpload,
        etterlevelseDokumentasjonId: etterlevelseDokumentasjon.id,
      } as IBehandlingensLivslopRequest

      //double check if behandlingslivslop already exist before submitting
      let existingBehandlingsLivslopId: string = ''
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
        if (submitedValues.id || existingBehandlingsLivslopId) {
          await updateBehandlingensLivslop(mutatedBehandlingensLivslop).then(
            (response: IBehandlingensLivslop) => {
              setBehandlingensLivslop(response)
              formRef.current.resetForm({
                values: mapBehandlingensLivslopRequestToFormValue(response),
              })
              setSavedSuccessful(true)
            }
          )
        } else {
          await createBehandlingensLivslop(mutatedBehandlingensLivslop).then(
            (response: IBehandlingensLivslop) => {
              setBehandlingensLivslop(response)
              formRef.current.resetForm({
                values: mapBehandlingensLivslopRequestToFormValue(response),
              })
              setSavedSuccessful(true)
            }
          )
        }
      }
    }
  }

  return (
    <div className='w-full'>
      {isLoading && <CenteredLoader />}
      {!isLoading && behandlingensLivslop && (
        <ContentLayout>
          {pvkDokument &&
            !isReadOnlyPvkStatus(pvkDokument.status) &&
            pvkDokument.status !== EPvkDokumentStatus.GODKJENT_AV_RISIKOEIER &&
            (user.isAdmin() || etterlevelseDokumentasjon.hasCurrentUserAccess) && (
              <div
                className={`pt-6 pr-4 flex flex-col gap-4 col-span-8 ${hasPvoComment ? 'w-1/2' : 'flex-1'}`}
              >
                <Formik
                  validateOnBlur={false}
                  validateOnChange={false}
                  onSubmit={async (values: IBehandlingensLivslopRequest) => {
                    await submit(values)
                  }}
                  initialValues={mapBehandlingensLivslopRequestToFormValue(behandlingensLivslop)}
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
                    <Form>
                      <div className='flex justify-center'>
                        <div className='max-w-[75ch] w-full'>
                          <Heading level='1' size='medium' className='mb-5'>
                            Behandlingens livsløp
                          </Heading>

                          <InfoChangesMadeAfterApproval
                            pvkDokument={pvkDokument}
                            behandlingensLivslop={behandlingensLivslop}
                          />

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
                              height='5.75rem'
                              noPlaceholder
                              label='Legg eventuelt inn en beskrivelse av behandlingens livsløp'
                              name='beskrivelse'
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
                                  setSubmitClick(!submitClick)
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

                          {pvoTilbakemelding && etterlevelseDokumentasjon && (
                            <div className='mt-5'>
                              <div className='pt-6 border-t border-[#071a3636]'>
                                <BehandlingensLivsLopSidePanel
                                  etterlevelseDokumentasjon={etterlevelseDokumentasjon}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </Form>
                  )}
                </Formik>
                <AlertPvoUnderArbeidModal
                  isOpen={isPvoAlertModalOpen}
                  onClose={() => setIsPvoAlertModalOpen(false)}
                  pvkDokumentId={pvkDokument.id}
                />
              </div>
            )}

          {((pvkDokument &&
            (isReadOnlyPvkStatus(pvkDokument.status) ||
              pvkDokument.status === EPvkDokumentStatus.GODKJENT_AV_RISIKOEIER)) ||
            !(user.isAdmin() || etterlevelseDokumentasjon.hasCurrentUserAccess)) && (
            <BehandlingensLivslopReadOnlyContent
              etterlevelseDokumentasjon={etterlevelseDokumentasjon}
              behandlingensLivslop={mapBehandlingensLivslopRequestToFormValue(behandlingensLivslop)}
              isChangesMadeSinceLastSubmission={isChangesMadeSinceLastApproval}
              endringerTilRisikoeier
              noSidePanelContent
            />
          )}

          {/* Sidepanel */}
          <div className={hasPvoComment ? 'w-1/2' : ''}>
            {hasPvoComment && relevantVurdering && (
              <PvkSidePanelWrapper wide>
                {[undefined, null, ''].includes(pvkDokument.godkjentAvRisikoeierDato) && (
                  <PvoTilbakemeldingReadOnly
                    relevantVurdering={relevantVurdering}
                    tilbakemeldingsinnhold={relevantVurdering.behandlingenslivslop}
                    sentDate={relevantVurdering.sendtDato}
                  />
                )}
                {pvkDokument.antallInnsendingTilPvo >= 1 && (
                  <div className='mt-10'>
                    <PvoTilbakemeldingsHistorikk
                      pvkDokument={pvkDokument}
                      pvoTilbakemelding={pvoTilbakemelding}
                      fieldName='behandlingenslivslop'
                      relevantVurdering={relevantVurdering}
                      forPvo={false}
                    />
                  </div>
                )}
              </PvkSidePanelWrapper>
            )}

            {!hasPvoComment && (
              // Don't remove this div. Sticky will not work without it.
              <div>
                <div className='pl-6 border-l border-[#071a3636] w-full max-w-lg sticky top-4'>
                  <div className='overflow-auto h-[90vh]'>
                    <BehandlingensLivsLopSidePanel
                      etterlevelseDokumentasjon={etterlevelseDokumentasjon}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          {/* Slutt på sidepanel innhold*/}
        </ContentLayout>
      )}
      <FormButtons
        etterlevelseDokumentasjonId={etterlevelseDokumentasjon.id}
        activeStep={activeStep}
        setActiveStep={setActiveStep}
        setSelectedStep={setSelectedStep}
      />
    </div>
  )
}

export default BehandlingensLivslopView
