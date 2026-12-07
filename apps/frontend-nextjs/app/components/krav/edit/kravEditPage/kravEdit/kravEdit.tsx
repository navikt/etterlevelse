'use client'

import { Heading, Link, LocalAlert } from '@navikt/ds-react'
import { AxiosError } from 'axios'
import { Formik } from 'formik'
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useRouter } from 'next/navigation'
import { FunctionComponent, RefObject, useContext, useMemo, useRef, useState } from 'react'
import { getEtterlevelserByKravNumberKravVersion } from '@/api/etterlevelse/etterlevelseApi'
import { kravMapToFormVal, updateKrav } from '@/api/krav/kravApi'
import { Form } from '@/components/common/form/Form'
import StatusTag from '@/components/common/statusTag/statusTagComponent'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { UnsavedChangesGuard } from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import { kravEditValidation } from '@/components/krav/edit/form/schema/kravEditValidation'
import { PageLayout } from '@/components/others/scaffold/scaffold'
import { IPageResponse } from '@/constants/commonConstants'
import { IEtterlevelse } from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import { EListName, ICode, TLovCode } from '@/constants/kodeverk/kodeverkConstants'
import { EKravStatus, IKrav, IKravVersjon, TKravQL } from '@/constants/krav/kravConstants'
import { CodelistContext } from '@/provider/kodeverk/kodeverkProvider'
import { kravNummerVersjonUrl } from '@/routes/krav/kravRoutes'
import { kravBreadCrumbPath } from '@/util/breadCrumbPath/breadCrumbPath'
import { KravFormFields } from '../../form/kravFormFields/kravFormFields'
import ErrorModal from '../errorModal/errorModal'
import { KravEditButtons } from '../kravEditButtons/kravEditButtons'

type TProps = {
  krav: TKravQL
  alleKravVersjonerUtenUtkast: IKravVersjon[]
  alleKravVersjoner: IKravVersjon[]
  isEditingUtgaattKrav: any
}

export const KravEdit: FunctionComponent<TProps> = ({
  krav,
  alleKravVersjonerUtenUtkast,
  alleKravVersjoner,
  isEditingUtgaattKrav,
}) => {
  const router: AppRouterInstance = useRouter()
  const formRef: RefObject<any> = useRef(undefined)

  const [showErrorModal, setShowErrorModal] = useState(false)
  const [errorModalMessage, setErrorModalMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const codelist = useContext(CodelistContext)

  const nyKravVersjonIUtkast = useMemo(() => {
    const finnesNyVersjonIUtkast = alleKravVersjoner.filter(
      (nyKrav) =>
        Number(nyKrav.kravVersjon) > Number(krav.kravVersjon) &&
        nyKrav.kravStatus === EKravStatus.UTKAST
    )

    if (finnesNyVersjonIUtkast.length > 0) {
      return finnesNyVersjonIUtkast[0]
    } else {
      return undefined
    }
  }, [alleKravVersjoner])

  const close = (krav: IKrav): void => {
    if (krav) {
      router.push(kravNummerVersjonUrl(krav.kravNummer, krav.kravVersjon))
    }
  }

  const submit = async (formKrav: TKravQL): Promise<void> => {
    const regelverk: TLovCode = codelist.utils.getCode(
      EListName.LOV,
      formKrav.regelverk[0]?.lov.code
    ) as TLovCode
    const underavdeling: ICode = codelist.utils.getCode(
      EListName.UNDERAVDELING,
      regelverk?.data?.underavdeling
    ) as ICode
    const mutatedKrav: TKravQL = {
      ...formKrav,
      underavdeling: underavdeling as ICode | undefined,
    }

    const etterlevelser: IPageResponse<IEtterlevelse> =
      await getEtterlevelserByKravNumberKravVersion(formKrav.kravNummer, formKrav.kravVersjon)

    // Only block when transitioning from non-UTKAST to UTKAST while there are etterlevelser
    const isTransitionToUtkast =
      krav.status !== EKravStatus.UTKAST && formKrav.status === EKravStatus.UTKAST

    if (etterlevelser.totalElements > 0 && isTransitionToUtkast) {
      setErrorModalMessage(
        'Du kan ikke sette dette kravet til «Utkast» fordi det er minst en etterlevelse som bruker kravet i sin dokumentasjon.'
      )
      setShowErrorModal(true)
    } else if (formKrav.id) {
      const krav = await updateKrav(mutatedKrav).catch((error: AxiosError<{ message?: string }>) =>
        setErrorMessage(error.response?.data.message || '')
      )

      if (krav) {
        close(krav)
      }
    }
  }

  return (
    <PageLayout
      pageTitle='Rediger krav'
      currentPage='Rediger krav'
      breadcrumbPaths={[kravBreadCrumbPath]}
      key={`K${krav?.kravNummer}${krav?.kravVersjon}`}
    >
      <div>
        <Formik
          initialValues={kravMapToFormVal(krav as TKravQL)}
          onSubmit={submit}
          validationSchema={kravEditValidation({
            alleKravVersjonerUtenUtkast,
            isEditingUtgaattKrav,
          })}
          validateOnChange={false}
          validateOnBlur={false}
          innerRef={formRef}
        >
          {({ values, errors, isSubmitting, submitForm, initialValues, setFieldValue }) => (
            <>
              <Form>
                <div>
                  <div className='w-full'>
                    <Heading level='1' size='large' className='mb-2.5'>
                      Rediger krav
                    </Heading>
                    <div className='flex items-center gap-2'>
                      <Heading level='2' size='medium'>
                        {`K${krav.kravNummer}.${krav.kravVersjon} ${krav.navn}`}{' '}
                      </Heading>

                      <StatusTag status={initialValues.status} />
                    </div>
                  </div>

                  {nyKravVersjonIUtkast && (
                    <LocalAlert status='warning' className='mt-3 mb-6'>
                      <LocalAlert.Header>
                        <LocalAlert.Title>
                          Det finnes et utkast til en nyere versjon av dette kravet.
                        </LocalAlert.Title>
                      </LocalAlert.Header>
                      <LocalAlert.Content>
                        <Link
                          href={`/krav/${nyKravVersjonIUtkast.kravId}`}
                          rel='noopener noreferrer'
                          target={'_blank'}
                        >
                          Gå til K{nyKravVersjonIUtkast.kravNummer}.
                          {nyKravVersjonIUtkast.kravVersjon} {nyKravVersjonIUtkast.kravNavn} (åpner
                          i en ny fane)
                        </Link>
                      </LocalAlert.Content>
                    </LocalAlert>
                  )}

                  <KravFormFields
                    mode='edit'
                    kravVersjon={values.kravVersjon}
                    errors={errors}
                    isEditingUtgaattKrav={isEditingUtgaattKrav}
                  />
                  <KravEditButtons
                    krav={krav}
                    values={values}
                    setFieldValue={setFieldValue}
                    isSubmitting={isSubmitting}
                    submitForm={submitForm}
                    initialValues={initialValues}
                    errorMessage={errorMessage}
                    setErrorMessage={setErrorMessage}
                  />
                  <div className='py-12'>
                    <TextAreaField
                      label='Notater (Kun synlig for kraveier)'
                      name='notat'
                      height='15.625rem'
                      markdown
                    />
                  </div>
                  <ErrorModal
                    isOpen={showErrorModal}
                    errorMessage={errorModalMessage}
                    submit={setShowErrorModal}
                  />
                </div>
              </Form>
              <UnsavedChangesGuard
                formRef={formRef}
                navigateUrl={kravNummerVersjonUrl(krav.kravNummer, krav.kravVersjon)}
              />
            </>
          )}
        </Formik>
      </div>
    </PageLayout>
  )
}
