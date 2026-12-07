import { Button, ErrorSummary, Modal } from '@navikt/ds-react'
import { Formik } from 'formik'
import _ from 'lodash'
import { FunctionComponent, RefObject, useEffect, useId, useRef, useState } from 'react'
import { mapRisikoscenarioToFormValue } from '@/api/risikoscenario/risikoscenarioApi'
import { Form } from '@/components/common/form/Form'
import { TextAreaField } from '@/components/common/textAreaField/textAreaField'
import { EEtterlevelseDokumentFormConstants } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonForm/etterlevelseDokumentasjonFormConstants'
import { IRisikoscenario } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'
import { OvrigToKravSpesifikkRisikoscenarioField } from './field/ovrigToKravSpesifikkRisikoscenarioField'
import RisikoscenarioKonsekvensnivaaField from './field/risikoscenarioKonsekvensnivaaField'
import RisikoscenarioSannsynlighetField from './field/risikoscenarioSannsynlighetField'
import { risikoscenarioCreateValidation } from './risikoscenarioSchema'

type TProps = {
  headerText: string
  mode: 'create' | 'update'
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  initialValues: Partial<IRisikoscenario>
  submit: (risikoscenario: IRisikoscenario) => void
  formRef?: RefObject<any>
}

const RisikoscenarioModalForm: FunctionComponent<TProps> = ({
  headerText,
  isOpen,
  mode,
  setIsOpen,
  submit,
  initialValues,
  formRef,
}) => {
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const localFormRef: RefObject<any> = useRef(undefined)
  // Use the shared stepper formRef when provided so the page-level unsaved guard sees this modal
  const activeFormRef: RefObject<any> = formRef ?? localFormRef
  const [validateOnBlur, setValidateOnBlur] = useState(false)
  const [submitClick, setSubmitClick] = useState<boolean>(false)
  const formId = useId()

  useEffect(() => {
    if (!_.isEmpty(activeFormRef?.current?.errors) && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [submitClick])

  useEffect(() => {
    // Clear the shared ref on close so a closed modal's stale dirty state isn't read later
    return () => {
      if (formRef) {
        formRef.current = undefined
      }
    }
  }, [formRef])

  return (
    <Modal
      width='780px'
      header={{ heading: headerText }}
      open={isOpen}
      onClose={() => setIsOpen(false)}
    >
      <Formik
        validateOnBlur={validateOnBlur}
        validateOnChange={false}
        onSubmit={submit}
        validationSchema={risikoscenarioCreateValidation()}
        initialValues={mapRisikoscenarioToFormValue(initialValues)}
        innerRef={activeFormRef}
      >
        {({ errors, values }) => (
          <>
            <Modal.Body className='flex-1 min-h-0'>
              <Form id={formId}>
                <>
                  <TextAreaField
                    rows={1}
                    name='navn'
                    label='Navngi risikoscenarioet'
                    noPlaceholder
                    caption='Velg et navn som gjør scenarioet lett å skille fra andre'
                  />

                  <div className='mt-3'>
                    <TextAreaField
                      rows={3}
                      noPlaceholder
                      label='Beskriv risikoscenarioet'
                      name='beskrivelse'
                    />
                  </div>
                </>

                <RisikoscenarioSannsynlighetField />

                <RisikoscenarioKonsekvensnivaaField />

                {mode === 'update' && (
                  <OvrigToKravSpesifikkRisikoscenarioField
                    generelScenarioFormValue={values.generelScenario}
                    relevanteKravNummerFormValue={values.relevanteKravNummer}
                    isOvrigScenario={!!initialValues.generelScenario}
                  />
                )}

                {!_.isEmpty(errors) && (
                  <div className='mt-5'>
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
                  </div>
                )}
              </Form>
            </Modal.Body>

            <Modal.Footer>
              <div className='flex gap-2 mt-5'>
                <Button
                  form={formId}
                  type='submit'
                  onClick={() => {
                    errorSummaryRef.current?.focus()
                    setValidateOnBlur(true)
                    setSubmitClick(!submitClick)
                  }}
                >
                  Lagre risikoscenario
                </Button>
                <Button onClick={() => setIsOpen(false)} type='button' variant='secondary'>
                  Avbryt, ikke lagre
                </Button>
              </div>
            </Modal.Footer>
          </>
        )}
      </Formik>
    </Modal>
  )
}

export default RisikoscenarioModalForm
