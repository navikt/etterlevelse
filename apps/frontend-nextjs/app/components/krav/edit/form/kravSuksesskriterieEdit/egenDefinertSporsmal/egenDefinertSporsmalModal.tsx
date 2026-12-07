'use client'

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '@navikt/aksel-icons'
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
import {
  Field,
  FieldArray,
  FieldArrayRenderProps,
  FieldProps,
  Formik,
  FormikErrors,
  getIn,
} from 'formik'
import _ from 'lodash'
import { FunctionComponent, RefObject, useEffect, useRef, useState } from 'react'
import { Form } from '@/components/common/form/Form'
import {
  EKonsekvensType,
  ESporsmalType,
  IEgenDefinertSporsmal,
  IEgenDefinertSvar,
  ISuksesskriterie,
} from '@/constants/krav/kravConstants'
import { isFlerValg } from '@/util/krav/suksesskriterie/egenDefinertUtil'
import { egenDefinertSporsmalSchema } from '../../schema/egenDefinertSposmalSchema'
import {
  IngenKonsekvensAlert,
  KonsekvensSelect,
  KreverBegrunnelseCheckbox,
} from './egenDefinertSporsmalCommon'

type TProps = {
  isOpen: boolean
  setIsOpen: (value: boolean) => void
  suksesskriterium: ISuksesskriterie
  index: number
  fieldArrayRenderProps: FieldArrayRenderProps
  update: (felter: Partial<ISuksesskriterie>) => void
  setMoved: (value: boolean) => void
  editValue?: IEgenDefinertSporsmal
}

const nextId = (egenDefinertSporsmaler: IEgenDefinertSporsmal[]): number => {
  const max =
    _.max(egenDefinertSporsmaler.map((egenDefinertSporsmal) => egenDefinertSporsmal.id)) || 0
  return max + 1
}

const errorPaths = (values: IEgenDefinertSporsmal): string[] => [
  'sporsmalType',
  'sporsmal',
  'konsekvensVedJa',
  'konsekvensVedNei',
  'svarAlternativer',
  ...(values.svarAlternativer || []).flatMap((_svarAlternativ, svarIndex) => [
    `svarAlternativer[${svarIndex}].egenDefinertSvar`,
    `svarAlternativer[${svarIndex}].konsekvensAvSvar`,
  ]),
]

const summaryErrors = (
  values: IEgenDefinertSporsmal,
  errors: FormikErrors<IEgenDefinertSporsmal>
): { path: string; error: string }[] =>
  errorPaths(values)
    .map((path) => ({ path, error: getIn(errors, path) }))
    .filter(
      (item): item is { path: string; error: string } =>
        typeof item.error === 'string' && !!item.error
    )

const EgenDefinertSporsmalModal: FunctionComponent<TProps> = ({
  isOpen,
  setIsOpen,
  suksesskriterium,
  index,
  fieldArrayRenderProps,
  update,
  setMoved,
  editValue,
}) => {
  const [submitClick, setSubmitClick] = useState<boolean>(false)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const formRef: RefObject<any> = useRef(undefined)

  const initialValues: IEgenDefinertSporsmal = editValue || {
    id: nextId(suksesskriterium.egenDefinertSporsmaler || []),
    sporsmalType: ESporsmalType.UNDEFINED,
    sporsmal: '',
    konsekvensVedJa: undefined,
    kreverBegrunnelseVedJa: false,
    konsekvensVedNei: undefined,
    kreverBegrunnelseVedNei: false,
    svarAlternativer: [
      {
        id: 1,
        egenDefinertSvar: '',
        konsekvensAvSvar: undefined,
        kreverBegrunnelse: false,
      },
      {
        id: 2,
        egenDefinertSvar: '',
        konsekvensAvSvar: undefined,
        kreverBegrunnelse: false,
      },
    ],
  }

  const submit = (submitedValue: IEgenDefinertSporsmal) => {
    const eksisterendeSporsmaler: IEgenDefinertSporsmal[] =
      fieldArrayRenderProps.form.values.suksesskriterier[index].egenDefinertSporsmaler || []

    update({
      egenDefinertSporsmaler: editValue
        ? eksisterendeSporsmaler.map((sporsmal) =>
            sporsmal.id === editValue.id ? submitedValue : sporsmal
          )
        : [...eksisterendeSporsmaler, submitedValue],
    })

    const minstEttKonsekvensIkkeSattTilIngen =
      submitedValue.sporsmalType === ESporsmalType.JA_NEI
        ? submitedValue.konsekvensVedJa !== EKonsekvensType.INGEN_KONSEKVENS ||
          submitedValue.konsekvensVedNei !== EKonsekvensType.INGEN_KONSEKVENS
        : isFlerValg(submitedValue.sporsmalType)
          ? submitedValue.svarAlternativer?.some(
              (svar) => svar.konsekvensAvSvar !== EKonsekvensType.INGEN_KONSEKVENS
            )
          : false

    if (minstEttKonsekvensIkkeSattTilIngen) {
      setMoved(false)
    }

    setIsOpen(false)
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
          {({ errors, submitForm, values }) => {
            return (
              <Form className='flex min-h-0 flex-col'>
                <Dialog.Header>
                  <Dialog.Title>
                    {editValue ? 'Rediger Spørsmålet' : 'Legg til et spørsmål'}
                  </Dialog.Title>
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

                  {values.sporsmalType !== ESporsmalType.UNDEFINED && (
                    <Heading level='2' size='small' className='mb-7 mt-6'>
                      Legg inn svar
                    </Heading>
                  )}

                  {values.sporsmalType === ESporsmalType.JA_NEI && (
                    <div>
                      <Box
                        padding='space-16'
                        background='brand-blue-soft'
                        borderRadius='0 0 0 8'
                        className='mb-5'
                      >
                        <KonsekvensSelect
                          formValues={values}
                          name='konsekvensVedJa'
                          label='Hvilken konsekvens vil Ja ha for oppfyllelse av sukseskriteriet?'
                          suksesskriterium={suksesskriterium}
                          marginBottom
                        />

                        <KreverBegrunnelseCheckbox name='kreverBegrunnelseVedJa' />
                      </Box>
                      <Box padding='space-16' background='brand-blue-soft' borderRadius='0 0 0 8'>
                        <KonsekvensSelect
                          formValues={values}
                          name='konsekvensVedNei'
                          label='Hvilken konsekvens vil Nei ha for oppfyllelse av sukseskriteriet?'
                          suksesskriterium={suksesskriterium}
                          marginBottom
                        />

                        <KreverBegrunnelseCheckbox name='kreverBegrunnelseVedNei' />
                      </Box>

                      {values.konsekvensVedJa === EKonsekvensType.INGEN_KONSEKVENS &&
                        values.konsekvensVedNei === EKonsekvensType.INGEN_KONSEKVENS && (
                          <div className='my-7'>
                            <IngenKonsekvensAlert />
                          </div>
                        )}
                    </div>
                  )}

                  {isFlerValg(values.sporsmalType) && (
                    <EgenDefinertSvarList suksesskriterium={suksesskriterium} />
                  )}

                  {!_.isEmpty(errors) && (
                    <ErrorSummary
                      ref={errorSummaryRef}
                      heading='For å lagre dette spørsmålet, må du rette opp følgende:'
                      className='mt-7.5'
                    >
                      {summaryErrors(values, errors).map(({ path, error }) => (
                        <ErrorSummary.Item href={`#${path}`} key={path}>
                          {error}
                        </ErrorSummary.Item>
                      ))}
                    </ErrorSummary>
                  )}
                </Dialog.Body>
                <Dialog.Footer>
                  <Dialog.CloseTrigger>
                    <Button type='button' variant='secondary'>
                      {editValue ? 'Avbryt, ikke lagre' : 'Avbryt, ikke opprett'}
                    </Button>
                  </Dialog.CloseTrigger>
                  <Button
                    type='button'
                    onClick={async () => {
                      await submitForm()
                      setSubmitClick(!submitClick)
                    }}
                  >
                    {editValue ? 'Lagre spørsmål og svar' : 'Opprett spørsmål og svar'}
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

const nextIdEgenDefinertSvar = (egenDefinertSvar: IEgenDefinertSvar[]): number => {
  const max = _.max(egenDefinertSvar.map((svar) => svar.id)) || 0
  return max + 1
}

type TEgenDefinertSvarViewProps = {
  suksesskriterium: ISuksesskriterie
}

const EgenDefinertSvarList: FunctionComponent<TEgenDefinertSvarViewProps> = ({
  suksesskriterium,
}) => (
  <FieldArray name='svarAlternativer'>
    {({ form, push, remove, move }: FieldArrayRenderProps) => {
      const svarAlternativer: IEgenDefinertSvar[] = form.values.svarAlternativer || []
      const svarAlternativAntall = form.values.svarAlternativer.length || 0

      return (
        <div id='svarAlternativer'>
          {svarAlternativer.map((svarAlternativ, svarIndex) => {
            const name = `svarAlternativer[${svarIndex}]`

            return (
              <Box
                key={svarAlternativ.id}
                padding='space-16'
                background='brand-blue-soft'
                borderRadius='0 0 0 8'
                className='mb-8 relative'
              >
                <div className='flex items-center absolute right-4 top-5 gap-2'>
                  {svarAlternativAntall - 1 > svarIndex && (
                    <Button
                      type='button'
                      variant='secondary'
                      icon={<ArrowDownIcon title={`Flytt svar ${svarIndex + 1} ned`} />}
                      onClick={() => move(svarIndex, svarIndex + 1)}
                    />
                  )}

                  {svarIndex > 0 && (
                    <Button
                      type='button'
                      variant='secondary'
                      icon={<ArrowUpIcon title={`Flytt svar ${svarIndex + 1} opp`} />}
                      onClick={() => move(svarIndex, svarIndex - 1)}
                    />
                  )}

                  {svarAlternativAntall > 2 && (
                    <Button
                      type='button'
                      variant='tertiary'
                      size='small'
                      icon={<TrashIcon aria-hidden />}
                      onClick={() => remove(svarIndex)}
                      className='ml-4'
                    >
                      Slett svar
                    </Button>
                  )}
                </div>

                <Field name={`${name}.egenDefinertSvar`}>
                  {({ field, meta }: FieldProps<string>) => (
                    <TextField
                      {...field}
                      id={field.name}
                      label='Legg inn et svar som etterlever kan velge'
                      autoComplete='off'
                      className='mb-5 mt-8'
                      error={meta.error}
                    />
                  )}
                </Field>

                <KonsekvensSelect
                  formValues={form.values}
                  name={`${name}.konsekvensAvSvar`}
                  label='Dersom etterleveren markerer dette valget, hvilken konsekvens vil det ha for oppfyllelse av suksesskriteriet?'
                  suksesskriterium={suksesskriterium}
                  egenDefinertSvarIndex={svarIndex}
                  marginBottom
                />

                <KreverBegrunnelseCheckbox name={`${name}.kreverBegrunnelse`} />
              </Box>
            )
          })}

          {svarAlternativer.every(
            (svar) => svar.konsekvensAvSvar === EKonsekvensType.INGEN_KONSEKVENS
          ) && (
            <div className='my-7'>
              <IngenKonsekvensAlert />
            </div>
          )}

          <Button
            type='button'
            variant='secondary'
            icon={<PlusIcon aria-hidden />}
            size='small'
            onClick={() =>
              push({
                id: nextIdEgenDefinertSvar(svarAlternativer),
                egenDefinertSvar: '',
                konsekvensAvSvar: undefined,
                kreverBegrunnelse: false,
              })
            }
          >
            Legg til flere alternative valg
          </Button>
        </div>
      )
    }}
  </FieldArray>
)

export default EgenDefinertSporsmalModal
