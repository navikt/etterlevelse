'use client'

import { Heading, Link, Loader, LocalAlert } from '@navikt/ds-react'
import { Form, Formik } from 'formik'
import { Params } from 'next/dist/server/request/params'
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useParams, useRouter } from 'next/navigation'
import { RefObject, useContext, useEffect, useRef, useState } from 'react'
import { GetKravData } from '@/api/krav/edit/kravEditApi'
import { createKrav, getKravByKravNummer, kravMapToFormVal } from '@/api/krav/kravApi'
import { FormError } from '@/components/common/modalSchema/formError/formError'
import StatusTag from '@/components/common/statusTag/StatusTag'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { UnsavedChangesGuard } from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import { ContentLayout } from '@/components/others/layout/content/content'
import { PageLayout } from '@/components/others/scaffold/scaffold'
import { EListName, ICode, TLovCode } from '@/constants/kodeverk/kodeverkConstants'
import { IKravDataProps, TKravById } from '@/constants/krav/edit/kravEditConstant'
import { EKravStatus, IKrav, TKravQL } from '@/constants/krav/kravConstants'
import { CodelistContext } from '@/provider/kodeverk/kodeverkProvider'
import { kravNummerVersjonUrl } from '@/routes/krav/kravRoutes'
import { kravNewVersionValidation } from '@/test/krav/schemaValidation/kravSchemaValidation'
import { kravBreadCrumbPath } from '@/util/breadCrumbPath/breadCrumbPath'
import { KravFormFields } from '../form/kravFormFields/kravFormFields'
import { KravStandardButtons } from '../form/kravStandardButtons/kravStandardButtons'

export const KravNyVersjonPage = () => {
  const router: AppRouterInstance = useRouter()
  const params: Params = useParams()
  const formRef: RefObject<any> = useRef(undefined)
  const [krav, setKrav] = useState<TKravQL | undefined>()

  const kravData: IKravDataProps | undefined = GetKravData(params)
  const kravQuery: TKravById | undefined = kravData?.kravQuery
  const kravLoading: boolean | undefined = kravData?.kravLoading
  const codelist = useContext(CodelistContext)

  const [kravNyUtkastVersjon, setKravNyUtkastVersjon] = useState<IKrav>()
  const [checkForNyUtkastKrav, setCheckForNyUtkastKrav] = useState<boolean>(false)

  const submit = async (krav: TKravQL): Promise<void> => {
    const regelverk: TLovCode = codelist.utils.getCode(
      EListName.LOV,
      krav.regelverk[0]?.lov.code
    ) as TLovCode
    const underavdeling: ICode = codelist.utils.getCode(
      EListName.UNDERAVDELING,
      regelverk?.data?.underavdeling
    ) as ICode
    const mutatedKrav: TKravQL = {
      ...krav,
      underavdeling: underavdeling as ICode,
    }
    close(await createKrav(mutatedKrav))
  }

  const close = (krav: IKrav): void => {
    if (krav) {
      router.push(kravNummerVersjonUrl(krav.kravNummer, krav.kravVersjon))
    }
  }

  useEffect(() => {
    ;(async () => {
      if (kravQuery?.kravById)
        setKrav({
          ...kravQuery.kravById,
          id: '',
          kravVersjon: kravQuery.kravById.kravVersjon + 1,
          nyKravVersjon: true,
          status: EKravStatus.UTKAST,
        })
    })()
  }, [kravQuery])

  useEffect(() => {
    ;(async () => {
      if (kravQuery) {
        setCheckForNyUtkastKrav(true)
        if (kravQuery.kravById.status === EKravStatus.AKTIV) {
          await getKravByKravNummer(kravQuery.kravById.kravNummer)
            .then((response) => {
              const nyVersjonIUtkast = response.content.filter(
                (kravResp) =>
                  kravResp.kravVersjon > kravQuery.kravById.kravVersjon &&
                  kravResp.status !== EKravStatus.AKTIV
              )
              if (nyVersjonIUtkast.length !== 0) {
                setKravNyUtkastVersjon(nyVersjonIUtkast[0])
              }
            })
            .finally(() => setCheckForNyUtkastKrav(false))
        } else {
          setKravNyUtkastVersjon(kravQuery.kravById)
          setCheckForNyUtkastKrav(false)
        }
      }
    })()
  }, [kravQuery])

  return (
    <>
      {krav && (
        <PageLayout
          pageTitle='Rediger krav'
          currentPage='Rediger krav'
          breadcrumbPaths={[kravBreadCrumbPath]}
          key={`K${krav?.kravNummer}/${krav?.kravVersjon}`}
        >
          {(kravLoading || checkForNyUtkastKrav) && (
            <div className='w-full flex items-center flex-col'>
              <Loader size='3xlarge' />{' '}
            </div>
          )}

          {!kravLoading && !checkForNyUtkastKrav && kravNyUtkastVersjon === undefined && (
            <div>
              <Formik
                initialValues={kravMapToFormVal({ ...krav, versjonEndringer: '' })}
                onSubmit={submit}
                validationSchema={kravNewVersionValidation()}
                validateOnChange={false}
                validateOnBlur={false}
                innerRef={formRef}
              >
                {({ values, errors, isSubmitting, initialValues, submitForm }) => (
                  <>
                    <Form>
                      <div>
                        <div className='w-full'>
                          <Heading level='1' size='large' className='mb-2.5'>
                            Ny versjon
                          </Heading>

                          <div className='flex align-center gap-2'>
                            <Heading
                              level='2'
                              size='medium'
                              className='mb-2.5'
                            >{`K${krav?.kravNummer}.${krav?.kravVersjon} ${krav?.navn}`}</Heading>

                            <StatusTag status={initialValues.status} />
                          </div>

                          <LocalAlert status='warning' className='mt-3 mb-6'>
                            <LocalAlert.Header>
                              <LocalAlert.Title>
                                Sikker på at du vil opprette en ny versjon?
                              </LocalAlert.Title>
                            </LocalAlert.Header>
                            <LocalAlert.Content>
                              Ny versjon av kravet skal opprettes når det er vesentlige endringer i
                              kravet som gjør at teamene må revurdere sin besvarelse av kravet. Ved
                              alle mindre justeringer, endre i det aktive kravet, og da slipper
                              teamene å revurdere sin besvarelse.
                              <br />
                              <br />
                              Vær dessuten obs på at alle endringer du lagrer i den aktive
                              kravversjonen, vil overkjøre eventuelle endringer i denne kladden. Det
                              kan være lurt å avvente før du gjør omfattende endringer i kladden
                              dersom det er sannsynlig at den kan overskrives.
                            </LocalAlert.Content>
                          </LocalAlert>
                        </div>

                        <KravFormFields
                          mode='edit'
                          kravVersjon={values.kravVersjon}
                          errors={errors}
                        />

                        <div className='button_container flex flex-col mt-5 py-4 px-4 sticky bottom-0 border-t-2 z-10 bg-white'>
                          {errors.status && (
                            <div className='mb-3'>
                              <FormError fieldName='status' />
                            </div>
                          )}

                          <ContentLayout>
                            <KravStandardButtons
                              submitCancelButton={() => {
                                router.push(
                                  kravNummerVersjonUrl(krav.kravNummer, krav.kravVersjon - 1)
                                )
                              }}
                              submitSaveButton={() => {
                                values.status = EKravStatus.UTKAST
                                submitForm()
                              }}
                              createMode
                              kravStatus={values.status}
                              submitAktivButton={() => {
                                values.status = EKravStatus.AKTIV
                                submitForm()
                              }}
                              isSubmitting={isSubmitting}
                            />
                          </ContentLayout>
                        </div>
                        <div className='py-12'>
                          <TextAreaField
                            label='Notater (Kun synlig for kraveier)'
                            name='notat'
                            height='15.625rem'
                            markdown
                          />
                        </div>
                      </div>
                    </Form>
                    <UnsavedChangesGuard
                      formRef={formRef}
                      navigateUrl={kravNummerVersjonUrl(krav.kravNummer, krav.kravVersjon - 1)}
                    />
                  </>
                )}
              </Formik>
            </div>
          )}

          {!kravLoading && !checkForNyUtkastKrav && kravNyUtkastVersjon !== undefined && (
            <LocalAlert status='warning'>
              <LocalAlert.Header>
                <LocalAlert.Title>
                  Det finnes allerede en ny versjon av dette kravet i status utkast
                </LocalAlert.Title>
              </LocalAlert.Header>
              <LocalAlert.Content>
                Lenke til ny versjon av kravet{' '}
                <Link href={`/krav/${kravNyUtkastVersjon.id}`}>
                  K{kravNyUtkastVersjon.kravNummer}.{kravNyUtkastVersjon.kravVersjon}{' '}
                  {kravNyUtkastVersjon.navn}
                </Link>
              </LocalAlert.Content>
            </LocalAlert>
          )}
        </PageLayout>
      )}
    </>
  )
}
