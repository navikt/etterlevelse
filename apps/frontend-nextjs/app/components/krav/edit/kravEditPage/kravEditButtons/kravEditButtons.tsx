'use client'

import { Button, LocalAlert } from '@navikt/ds-react'
import { FormikErrors } from 'formik'
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useRouter } from 'next/navigation'
import { FunctionComponent, useContext, useEffect, useRef, useState } from 'react'
import { getKravByKravNumberAndVersion, kravMapToFormVal, updateKrav } from '@/api/krav/kravApi'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { ContentLayout } from '@/components/others/layout/content/content'
import { EKravStatus, IKrav, TKravQL } from '@/constants/krav/kravConstants'
import { UserContext } from '@/provider/user/userProvider'
import { kravNummerVersjonUrl, kravlisteQueryUrl } from '@/routes/krav/kravRoutes'
import { KravStandardButtons } from '../../form/kravStandardButtons/kravStandardButtons'
import { KravEditStatusModal } from '../kravEditStatusModal/kravEditStatusModal'

type TProps = {
  krav: IKrav
  values: TKravQL
  isSubmitting: boolean
  setFieldValue: (
    field: string,
    value: any,
    shouldValidate?: boolean | undefined
  ) => Promise<void | FormikErrors<TKravQL>>
  submitForm: (() => Promise<void>) & (() => Promise<any>)
  initialValues: TKravQL
  errorMessage: string
  setErrorMessage: (value: string) => void
}

export const KravEditButtons: FunctionComponent<TProps> = ({
  krav,
  values,
  isSubmitting,
  setFieldValue,
  submitForm,
  initialValues,
  errorMessage,
  setErrorMessage,
}) => {
  const router: AppRouterInstance = useRouter()
  const user = useContext(UserContext)

  const [utgaattKravMessage, setUtgaattKravMessage] = useState<boolean>(false)
  const [aktivKravMessage, setAktivKravMessage] = useState<boolean>(false)
  const errorAlertRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (errorMessage !== '') {
      errorAlertRef.current?.focus()
    }
  }, [errorMessage])

  return (
    <div className='button_container flex flex-col mt-5 py-4 px-4 sticky bottom-0 border-t-2 z-10 bg-white'>
      {errorMessage !== '' && (
        <LocalAlert ref={errorAlertRef} tabIndex={-1} status='error' className='my-3'>
          <LocalAlert.Header>
            <LocalAlert.Title>{errorMessage}</LocalAlert.Title>
            <LocalAlert.CloseButton onClick={() => setErrorMessage('')} />
          </LocalAlert.Header>
        </LocalAlert>
      )}

      <div className='flex w-full flex-row-reverse'>
        <KravStandardButtons
          submitCancelButton={() => {
            if (krav.kravNummer && krav.kravVersjon) {
              router.push(kravNummerVersjonUrl(krav.kravNummer, krav.kravVersjon))
            } else {
              router.push(kravlisteQueryUrl())
            }
          }}
          submitSaveButton={async () => {
            await setFieldValue('status', krav.status)
            await submitForm()
          }}
          kravStatus={krav.status}
          submitAktivButton={async () => {
            await setFieldValue('status', EKravStatus.AKTIV)
            await submitForm()
          }}
          isSubmitting={isSubmitting}
        />
        <ContentLayout>
          {krav.status === EKravStatus.AKTIV && (
            <div className='mr-2'>
              <Button
                variant='secondary'
                onClick={async () => {
                  await setFieldValue('status', EKravStatus.UTGAATT)
                  setUtgaattKravMessage(true)
                }}
                disabled={isSubmitting}
                type='button'
              >
                Sett kravet til utgått
              </Button>
            </div>
          )}

          {user.isAdmin() && krav.status === EKravStatus.UTGAATT && (
            <div className='mr-2'>
              <Button
                variant='secondary'
                onClick={() => setAktivKravMessage(true)}
                disabled={isSubmitting}
                type='button'
              >
                Sett versjonen til aktiv
              </Button>
            </div>
          )}

          {user.isAdmin() && krav.status !== EKravStatus.UTKAST && (
            <div className='mr-2'>
              <Button
                variant='secondary'
                onClick={async () => {
                  await setFieldValue('status', EKravStatus.UTKAST)
                  await submitForm()
                }}
                disabled={isSubmitting}
                type='button'
              >
                Sett kravet til utkast (KUN ADMIN)
              </Button>
            </div>
          )}

          <KravEditStatusModal
            status='utgått'
            open={utgaattKravMessage}
            brukerBeskjed='Denne handligen kan ikke reverseres'
            setKravMessage={async () => {
              await setFieldValue('status', initialValues.status)
              setUtgaattKravMessage(false)
            }}
            formComponent={
              <TextAreaField
                label='Beskriv hvorfor kravet er utgått'
                name='beskrivelse'
                height='15.625rem'
                markdown
              />
            }
          >
            <Button
              type='button'
              className='mr-4'
              variant='primary'
              onClick={() => {
                submitForm()

                if (values.beskrivelse) {
                  setUtgaattKravMessage(false)
                }
              }}
            >
              Ja, sett til utgått
            </Button>
          </KravEditStatusModal>

          <KravEditStatusModal
            status='aktiv'
            open={aktivKravMessage}
            brukerBeskjed='Kravet har en nyere versjon som settes til utkast'
            setKravMessage={() => setAktivKravMessage(false)}
          >
            <Button
              type='button'
              variant='primary'
              onClick={async () => {
                const newVersionOfKrav: IKrav | undefined = await getKravByKravNumberAndVersion(
                  krav.kravNummer,
                  krav.kravVersjon + 1
                )
                if (newVersionOfKrav) {
                  updateKrav(
                    kravMapToFormVal({
                      ...newVersionOfKrav,
                      status: EKravStatus.UTKAST,
                    }) as TKravQL
                  ).then(async () => {
                    await setFieldValue('status', EKravStatus.AKTIV)
                    await submitForm()
                    setAktivKravMessage(false)
                  })
                } else {
                  await setFieldValue('status', EKravStatus.AKTIV)
                  await submitForm()
                  setAktivKravMessage(false)
                }
              }}
            >
              Ja, sett til aktiv
            </Button>
          </KravEditStatusModal>
        </ContentLayout>
      </div>
    </div>
  )
}
