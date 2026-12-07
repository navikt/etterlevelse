import { Button, Checkbox, CheckboxGroup } from '@navikt/ds-react'
import { Field, FieldProps, Formik } from 'formik'
import { FunctionComponent, RefObject } from 'react'
import { mapRisikoscenarioToFormValue } from '@/api/risikoscenario/risikoscenarioApi'
import { Form } from '@/components/common/form/Form'
import { IRisikoscenario } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'

type TProps = {
  risikoscenario: IRisikoscenario
  submit: (risikoscenario: IRisikoscenario) => void
  formRef: RefObject<any>
  setIsIngenTilgangFormDirty: (state: boolean) => void
}

const IngenTiltakField: FunctionComponent<TProps> = ({
  risikoscenario,
  submit,
  formRef,
  setIsIngenTilgangFormDirty,
}) => (
  <div>
    <Formik
      initialValues={mapRisikoscenarioToFormValue(risikoscenario)}
      onSubmit={submit}
      innerRef={formRef}
    >
      {({ submitForm, values, resetForm, dirty, initialValues }) => (
        <Form>
          <Field name='ingenTiltak'>
            {(fieldProps: FieldProps) => (
              <CheckboxGroup
                legend=''
                hideLegend
                value={fieldProps.field.value ? ['ingenTiltak'] : []}
                onChange={(value) => {
                  const fieldValue: boolean = value.length > 0 ? true : false
                  fieldProps.form.setFieldValue('ingenTiltak', fieldValue)
                  if (fieldValue !== initialValues.ingenTiltak) {
                    setIsIngenTilgangFormDirty(true)
                  } else {
                    setIsIngenTilgangFormDirty(false)
                  }
                }}
              >
                <Checkbox value='ingenTiltak'>Vi skal ikke ha tiltak</Checkbox>
              </CheckboxGroup>
            )}
          </Field>

          <Button
            type='button'
            className={dirty ? 'mt-2' : 'mt-2 invisible pointer-events-none'}
            tabIndex={dirty ? 0 : -1}
            aria-hidden={!dirty}
            onClick={() => {
              submitForm()
              resetForm({ values })
            }}
          >
            Lagre
          </Button>
        </Form>
      )}
    </Formik>
  </div>
)

export default IngenTiltakField
