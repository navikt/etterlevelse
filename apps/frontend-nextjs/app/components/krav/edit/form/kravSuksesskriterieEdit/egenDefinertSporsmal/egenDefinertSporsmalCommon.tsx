'use client'

import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons'
import {
  Checkbox,
  CheckboxGroup,
  InfoCard,
  InlineMessage,
  LocalAlert,
  Select,
} from '@navikt/ds-react'
import { Field, FieldProps } from 'formik'
import { FunctionComponent, useMemo } from 'react'
import { ESuksesskriterieStatus } from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import {
  EKonsekvensType,
  ESporsmalType,
  IEgenDefinertSporsmal,
  ISuksesskriterie,
} from '@/constants/krav/kravConstants'

type TKonsekvensSelectProps = {
  formValues: IEgenDefinertSporsmal
  name: string
  label: string
  suksesskriterium: ISuksesskriterie
  egenDefinertSvarIndex?: number
  marginBottom?: boolean
}

export const KonsekvensSelect: FunctionComponent<TKonsekvensSelectProps> = ({
  formValues,
  name,
  label,
  suksesskriterium,
  egenDefinertSvarIndex,
  marginBottom,
}) => {
  const svarAlternativMedKonsekvensSomLåser = useMemo(
    () =>
      formValues.svarAlternativer?.filter(
        (svar) => svar.konsekvensAvSvar === EKonsekvensType.OPPFYLT_NAR_ALLE_SVAR_ER_VALGT
      ) ?? [],
    [formValues.svarAlternativer]
  )
  const erLåst =
    formValues.sporsmalType === ESporsmalType.FLER_VALG_MED_FLERE_SVAR &&
    egenDefinertSvarIndex !== undefined &&
    svarAlternativMedKonsekvensSomLåser.length > 0 &&
    svarAlternativMedKonsekvensSomLåser.every(
      (svar) => svar !== formValues.svarAlternativer?.[egenDefinertSvarIndex]
    )

  return (
    <Field name={name}>
      {({ field, meta, form }: FieldProps<string>) => (
        <div>
          {erLåst && (
            <div>
              <InlineMessage status='warning' className='mb-2.5'>
                Suksesskriteriet er oppfylt kun dersom etterleveren velger alle valg” ved et annet
                svaralternativ, er konsekvens for dette valget låst.
              </InlineMessage>
              <Select id={name} label={label} className={`${marginBottom ? 'mb-5' : ''}`} readOnly>
                <option value=''>
                  Suksesskriteriet er Oppfylt kun dersom etterleveren velger alle valg
                </option>
              </Select>
            </div>
          )}
          {!erLåst && (
            <Select
              {...field}
              id={name}
              label={label}
              className={`${marginBottom ? 'mb-5' : ''}`}
              error={meta.error}
            >
              <option value=''> </option>
              <option value={EKonsekvensType.INGEN_KONSEKVENS}>
                Foreløpig ingenting, etterlever fortsetter med dokumentering
              </option>
              <option value={EKonsekvensType.OPPFYLT}>Suksesskriteriet er oppfylt</option>
              {egenDefinertSvarIndex !== undefined &&
                form.values.sporsmalType === ESporsmalType.FLER_VALG_MED_FLERE_SVAR &&
                form.values.svarAlternativer.length > 1 && (
                  <option value={EKonsekvensType.OPPFYLT_NAR_ALLE_SVAR_ER_VALGT}>
                    Suksesskriteriet er Oppfylt kun dersom etterleveren velger alle valg
                  </option>
                )}
              <option value={EKonsekvensType.IKKE_OPPFYLT}>Suksesskriteriet er ikke oppfylt</option>
              {!suksesskriterium.deaktiverteSuksesskriterieStatus.includes(
                ESuksesskriterieStatus.IKKE_RELEVANT
              ) && (
                <option value={EKonsekvensType.IKKE_RELEVANT}>
                  Suksesskriteriet er ikke relevant
                </option>
              )}
            </Select>
          )}

          {field.value === EKonsekvensType.OPPFYLT_NAR_ALLE_SVAR_ER_VALGT && !erLåst && (
            <InfoCard data-color='warning' className='mb-5'>
              <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                Basert på ditt valg, vil alle andre avkrysningsbokser som etterlever kan velge,
                låses med samme status. Dersom du ombestemmer deg, må du tilbake til dette feltet,
                og endre valget ditt.
              </InfoCard.Message>
            </InfoCard>
          )}
        </div>
      )}
    </Field>
  )
}

type TKreverBegrunnelseCheckboxProps = {
  name: string
}

export const KreverBegrunnelseCheckbox: FunctionComponent<TKreverBegrunnelseCheckboxProps> = ({
  name,
}) => (
  <Field name={name}>
    {({ field, form, meta }: FieldProps<boolean>) => (
      <CheckboxGroup
        legend='Etterlever må begrunne dette svaret'
        hideLegend
        id={name}
        error={meta.error}
        value={field.value === true ? [true] : []}
        onChange={(value: boolean[]) => {
          if (value.includes(true)) {
            form.setFieldValue(field.name, true)
          } else {
            form.setFieldValue(field.name, false)
          }
        }}
      >
        <Checkbox value={true}>Etterlever må begrunne dette svaret</Checkbox>
      </CheckboxGroup>
    )}
  </Field>
)

export const IngenKonsekvensAlert = () => (
  <LocalAlert status='warning' role='alert'>
    <LocalAlert.Header>
      <LocalAlert.Title>
        Svar på spørsmål må har betydning for om etterlever oppfyller suksesskriteriet
      </LocalAlert.Title>
    </LocalAlert.Header>
    <LocalAlert.Content>
      Egendefinerte spørsmål brukes for å bestemme om etterlever faktisk oppfyller suksesskriteriet.
      Det er lov å tilby noen svar uten betydning for oppfyllelse, for eksempel hvis du skal stille
      et betinget oppfølgingsspørsmål. Likevel må noen svar på et enkelt spørsmål ha betydning for
      suksesskriteriets oppfyllelse. Du må redigere spørsmålet.
    </LocalAlert.Content>
  </LocalAlert>
)
