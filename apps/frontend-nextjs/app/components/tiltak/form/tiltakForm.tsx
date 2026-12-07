'use client'

import {
  Button,
  Checkbox,
  CheckboxGroup,
  ErrorSummary,
  Heading,
  ReadMore,
  TextField,
} from '@navikt/ds-react'
import { Field, FieldProps, Formik } from 'formik'
import _ from 'lodash'
import { ChangeEvent, FunctionComponent, RefObject, useEffect, useRef, useState } from 'react'
import AsyncSelect from 'react-select/async'
import {
  searchResourceByNameOptions,
  useSearchTeamOptions,
} from '@/api/teamkatalogen/teamkatalogenApi'
import { mapTiltakToFormValue } from '@/api/tiltak/tiltakApi'
import { DropdownIndicator } from '@/components/common/dropdownIndicator/dropdownIndicator'
import { Form } from '@/components/common/form/Form'
import { DateField, InputField } from '@/components/common/inputs'
import LabelWithTooltip, {
  LabelWithDescription,
} from '@/components/common/labelWithoTootip.tsx/LabelWithTooltip'
import { FormError } from '@/components/common/modalSchema/formError/formError'
import { RenderTagList } from '@/components/common/renderTagList/renderTagList'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { EEtterlevelseDokumentFormConstants } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonForm/etterlevelseDokumentasjonFormConstants'
import { ITiltak } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/tiltak/tiltakConstants'
import { env } from '@/util/env/env'
import { noOptionMessage, selectOverrides } from '@/util/search/searchUtil'
import { tiltakSchemaValidation } from './tiltakSchema'

type TProps = {
  title?: string
  initialValues: ITiltak
  pvkDokumentId: string
  submit: (tiltak: ITiltak) => void
  close: () => void
  formRef?: RefObject<any>
}

const TiltakForm: FunctionComponent<TProps> = ({
  title,
  initialValues,
  pvkDokumentId,
  submit,
  close,
  formRef,
}) => {
  const [customPersonForDev, setCustomPersonForDev] = useState<string>('')
  const [validateOnBlur, setValidateOnBlur] = useState(false)
  const [submitClick, setSubmitClick] = useState<boolean>(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!_.isEmpty(formRef?.current.errors) && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [submitClick])

  useEffect(() => {
    const formHeader = document.getElementById('tiltakFormHeader')
    if (formHeader) {
      formHeader.scrollIntoView()
    }
  }, [])

  return (
    <Formik
      validateOnBlur={validateOnBlur}
      validateOnChange={false}
      onSubmit={submit}
      validationSchema={tiltakSchemaValidation()}
      initialValues={mapTiltakToFormValue({
        ...initialValues,
        pvkDokumentId: pvkDokumentId,
      })}
      innerRef={formRef}
    >
      {({ values, resetForm, submitForm, errors }) => (
        <Form>
          {title && (
            <div className='mb-5 border-t-2 mt-5'>
              <Heading size='medium' className='mt-5' id='tiltakFormHeader'>
                {title}
              </Heading>
            </div>
          )}

          <InputField
            marginBottom
            label='Navngi tiltaket'
            description='Velg et navn som lett kan skilles fra andre tiltak dere oppretter'
            name='navn'
            disablePlaceHolder
          />

          <TextAreaField
            label='Beskriv tiltaket nærmere'
            name='beskrivelse'
            rows={3}
            noPlaceholder
            marginBottom
          />

          <LabelWithDescription
            label='Legg til tiltaksansvarlig'
            description='Du må legge til minst et team og/eller en person'
          />

          <Field name='ansvarligTeam'>
            {(fieldRenderProps: FieldProps) => (
              <div className='flex-1'>
                <LabelWithDescription label='Søk etter tiltaksansvarlig team' />
                <div className='w-full'>
                  <AsyncSelect
                    aria-label={EEtterlevelseDokumentFormConstants.SOK_TEAM}
                    placeholder=''
                    tabSelectsValue={false}
                    components={{ DropdownIndicator }}
                    noOptionsMessage={({ inputValue }) => noOptionMessage(inputValue)}
                    controlShouldRenderValue={false}
                    loadingMessage={() => EEtterlevelseDokumentFormConstants.SOKER}
                    isClearable={false}
                    loadOptions={useSearchTeamOptions}
                    onChange={(value: any) => {
                      if (value && fieldRenderProps.form.values.ansvarligTeam.id !== value.id) {
                        fieldRenderProps.form.setFieldValue('ansvarligTeam', value)
                      }
                    }}
                    styles={selectOverrides}
                  />
                </div>
                <RenderTagList
                  list={[fieldRenderProps.form.values.ansvarligTeam.name]}
                  onRemove={() => {
                    fieldRenderProps.form.setFieldValue('ansvarligTeam', {})
                  }}
                />
              </div>
            )}
          </Field>

          <Field name='ansvarlig'>
            {(fieldRenderProps: FieldProps) => (
              <div className='my-5'>
                <LabelWithTooltip label='Søk etter tiltaksansvarlig person' tooltip='' />
                <div className='w-full'>
                  <AsyncSelect
                    aria-label='Søk etter person'
                    placeholder=''
                    tabSelectsValue={false}
                    components={{ DropdownIndicator }}
                    noOptionsMessage={({ inputValue }) => {
                      return noOptionMessage(inputValue)
                    }}
                    controlShouldRenderValue={false}
                    loadingMessage={() => EEtterlevelseDokumentFormConstants.SOKER}
                    isClearable={false}
                    loadOptions={searchResourceByNameOptions}
                    onChange={(value: any) => {
                      if (
                        value &&
                        fieldRenderProps.form.values.ansvarlig.navIdent !== value.navIdent
                      ) {
                        fieldRenderProps.form.setFieldValue('ansvarlig', value)
                      }
                    }}
                    styles={selectOverrides}
                  />
                  <RenderTagList
                    list={
                      fieldRenderProps.form.values.ansvarlig?.navIdent
                        ? [
                            `${fieldRenderProps.form.values.ansvarlig.fullName} (${fieldRenderProps.form.values.ansvarlig.navIdent})`,
                          ]
                        : []
                    }
                    onRemove={() => {
                      fieldRenderProps.form.setFieldValue('ansvarlig', {})
                    }}
                  />
                </div>

                {env.isDev && (
                  <ReadMore header='Hva hvis jeg ikke finner person'>
                    <div className='flex gap-2 items-end my-2'>
                      <TextField
                        label='Skriv inn Nav ident dersom du ikke finner person over'
                        value={customPersonForDev}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          setCustomPersonForDev(event.target.value)
                        }
                      />
                      <div>
                        <Button
                          type='button'
                          onClick={() => {
                            fieldRenderProps.form.setFieldValue('ansvarlig', {
                              navIdent: customPersonForDev,
                              givenName: customPersonForDev,
                              familyName: customPersonForDev,
                              fullName: customPersonForDev,
                              email: customPersonForDev,
                              resourceType: customPersonForDev,
                            })
                          }}
                        >
                          Legg til
                        </Button>
                      </div>
                    </div>
                    <RenderTagList
                      list={[
                        `${fieldRenderProps.form.values.ansvarlig.fullName} (${fieldRenderProps.form.values.ansvarlig.navIdent})`,
                      ]}
                      onRemove={() => {
                        fieldRenderProps.form.setFieldValue('ansvarlig', {})
                      }}
                    />
                  </ReadMore>
                )}
              </div>
            )}
          </Field>

          <div className='mb-5'>
            <DateField label='Legg inn tiltaksfrist' name='frist' />
            <FormError fieldName='frist' akselStyling />
          </div>

          <div className='mb-5'>
            <Field name='iverksatt'>
              {(fieldProps: FieldProps) => (
                <CheckboxGroup
                  legend=''
                  hideLegend
                  value={fieldProps.field.value ? ['iverksatt'] : []}
                  onChange={(value) => {
                    const fieldValue: boolean = value.length > 0 ? true : false
                    fieldProps.form.setFieldValue('iverksatt', fieldValue)
                  }}
                >
                  <Checkbox value='iverksatt'>Marker tiltaket som iverksatt</Checkbox>
                </CheckboxGroup>
              )}
            </Field>
          </div>

          {values.iverksatt && (
            <TextAreaField
              label='Beskriv nærmere hvordan tiltaket er iverksatt (valgfritt)'
              name='iverksettingsKommentar'
              rows={3}
              noPlaceholder
              marginBottom
            />
          )}

          {!_.isEmpty(errors) && (
            <ErrorSummary
              ref={errorSummaryRef}
              heading={EEtterlevelseDokumentFormConstants.ERROR_SUMMARY_HEADING}
            >
              {Object.entries(errors)
                .filter(([, error]) => error)
                .map(([key, error]) => (
                  <ErrorSummary.Item href={`#${key}`} key={key}>
                    {error as string}
                  </ErrorSummary.Item>
                ))}
            </ErrorSummary>
          )}

          <div className='flex gap-2 mt-5 mb-2'>
            <Button
              type='button'
              onClick={async () => {
                errorSummaryRef.current?.focus()
                setValidateOnBlur(true)
                await submitForm()
                setSubmitClick(!submitClick)
              }}
            >
              Lagre tiltak
            </Button>
            <Button
              type='button'
              variant='secondary'
              onClick={() => {
                resetForm()
                close()
              }}
            >
              Avbryt
            </Button>
          </div>
        </Form>
      )}
    </Formik>
  )
}

export default TiltakForm
