'use client'

import {
  Box,
  Button,
  Dialog,
  ErrorSummary,
  Heading,
  Radio,
  RadioGroup,
  TextField,
} from '@navikt/ds-react'
import { Field, FieldArrayRenderProps, FieldProps, Form, Formik } from 'formik'
import _ from 'lodash'
import { FunctionComponent, RefObject, useEffect, useRef, useState } from 'react'
import * as yup from 'yup'
import {
  EKonsekvensType,
  ESporsmalType,
  IEgenDefinertSporsmal,
  ISuksesskriterie,
} from '@/constants/krav/kravConstants'

type TProps = {
  isOpen: boolean
  setIsOpen: (value: boolean) => void
  suksesskriterium: ISuksesskriterie
  index: number
  fieldArrayRenderProps: FieldArrayRenderProps
  update: (felter: Partial<ISuksesskriterie>) => void
}

const nextId = (egenDefinertSporsmaler: IEgenDefinertSporsmal[]): number => {
  const max =
    _.max(egenDefinertSporsmaler.map((egenDefinertSporsmal) => egenDefinertSporsmal.id)) || 0
  return max + 1
}

const egenDefinertSporsmalSchema = yup.object({
  sporsmalType: yup
    .mixed<ESporsmalType>()
    .required('Du må velge hvilken type spørsmål etterlever skal besvare')
    .notOneOf(
      [ESporsmalType.UNDEFINED],
      'Du må velge hvilken type spørsmål etterlever skal besvare'
    ),
  sporsmal: yup.string().trim().required('Du må fylle ut spørsmålet som etterlever skal besvare'),
})

const EgenDefinertSporsmalModal: FunctionComponent<TProps> = ({
  isOpen,
  setIsOpen,
  suksesskriterium,
  index,
}) => {
  const [submitClick, setSubmitClick] = useState<boolean>(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const formRef: RefObject<any> = useRef(undefined)

  const initialValues: IEgenDefinertSporsmal = {
    id: nextId(suksesskriterium.egenDefinertSporsmaler || []),
    sporsmalType: ESporsmalType.UNDEFINED,
    sporsmal: '',
    konsekvensVedJa: EKonsekvensType.INGEN_KONSEKVENS,
    kreverBegrunnelseVedJa: false,
    konsekvensVedNei: EKonsekvensType.INGEN_KONSEKVENS,
    kreverBegrunnelseVedNei: false,
    svarAlternativer: [],
  }

  const submit = async (submitedValue: IEgenDefinertSporsmal) => {
    console.debug(submitedValue)
  }

  useEffect(() => {
    if (!_.isEmpty(formRef.current?.errors) && errorSummaryRef.current) {
      errorSummaryRef.current.focus()
    }
  }, [submitClick])

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Popup
        id={'egen_definert_sporsmal_modal_' + index}
        width='large'
        closeOnOutsideClick={false}
      >
        <Formik
          initialValues={initialValues}
          validationSchema={egenDefinertSporsmalSchema}
          validateOnChange={false}
          validateOnBlur={false}
          onSubmit={submit}
          innerRef={formRef}
        >
          {({ errors, submitForm }) => {
            return (
              <Form className='flex min-h-0 flex-col'>
                <Dialog.Header>
                  <Dialog.Title>Legg til et spørsmål</Dialog.Title>
                </Dialog.Header>
                <Dialog.Body>
                  <Heading level='2' size='small' className='mb-3'>
                    Velg spørsmålstype
                  </Heading>

                  <Box padding='space-16' background='brand-blue-soft' borderRadius='0 0 0 8'>
                    <Field name='sporsmalType'>
                      {({ field, form, meta }: FieldProps<ESporsmalType>) => (
                        <RadioGroup
                          legend='Hvilken type spørsmål må etterlever besvare?'
                          className='mb-6'
                          value={field.value}
                          error={meta.error}
                          onChange={(value: ESporsmalType) => form.setFieldValue(field.name, value)}
                          id='sporsmalType'
                        >
                          <Radio value={ESporsmalType.JA_NEI}>Ja/Nei valg</Radio>
                          <Radio value={ESporsmalType.FLER_VALG_MED_ET_SVAR}>
                            Egendefinert spørsmål med to eller flere valg, der etterlever kun får
                            velge ett
                          </Radio>
                          <Radio
                            value={ESporsmalType.FLER_VALG_MED_FLERE_SVAR}
                            description='Denne type svar tillater at etterlever også kan velge ingen av avkrysningsboksene. Når du skal tvinge et valg, bruk heller et annet type spørsmål.'
                          >
                            Egendefinert spørsmål med ett eller flere valg, der etterlever krysser
                            av for alle svar som stemmer.
                          </Radio>
                        </RadioGroup>
                      )}
                    </Field>

                    <Field name='sporsmal'>
                      {({ field, meta }: FieldProps<string>) => (
                        <TextField
                          {...field}
                          id='sporsmal'
                          label='Hva er spørsmålet som etterlever skal besvare?'
                          autoComplete='off'
                          error={meta.error}
                        />
                      )}
                    </Field>
                  </Box>

                  {!_.isEmpty(errors) && (
                    <ErrorSummary
                      ref={errorSummaryRef}
                      heading='For å lagre dette spørsmålet, må du rette opp følgende:'
                      className='mt-7.5'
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
                </Dialog.Body>
                <Dialog.Footer>
                  <Dialog.CloseTrigger>
                    <Button type='button' variant='secondary'>
                      Avbryt, ikke opprett
                    </Button>
                  </Dialog.CloseTrigger>
                  <Button
                    type='button'
                    onClick={async () => {
                      await submitForm()
                      setSubmitClick(!submitClick)
                    }}
                  >
                    Opprett spørsmål og svar
                  </Button>
                </Dialog.Footer>
              </Form>
            )
          }}
        </Formik>
      </Dialog.Popup>
    </Dialog>
  )
}

export default EgenDefinertSporsmalModal
