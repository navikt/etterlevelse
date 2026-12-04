'use client'

import { Checkbox, CheckboxGroup, Select } from '@navikt/ds-react'
import { Field, FieldProps } from 'formik'
import { FunctionComponent } from 'react'
import { ESuksesskriterieStatus } from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import { EKonsekvensType, ISuksesskriterie } from '@/constants/krav/kravConstants'
import { isFlerValg } from '@/util/krav/suksesskriterie/egenDefinertUtil'

type TKonsekvensSelectProps = {
  name: string
  label: string
  suksesskriterium: ISuksesskriterie
  egenDefinertSvarIndex?: number
  marginBottom?: boolean
}

export const KonsekvensSelect: FunctionComponent<TKonsekvensSelectProps> = ({
  name,
  label,
  suksesskriterium,
  egenDefinertSvarIndex,
  marginBottom,
}) => (
  <Field name={name}>
    {({ field, meta, form }: FieldProps<string>) => (
      <Select
        {...field}
        id={name}
        label={label}
        className={`${marginBottom ? 'mb-5' : ''}`}
        error={meta.error}
      >
        <option value=''></option>
        <option value={EKonsekvensType.INGEN_KONSEKVENS}>
          Foreløpig ingenting, etterlever fortsetter med dokumentering
        </option>
        <option value={EKonsekvensType.OPPFYLT}>Suksesskriteriet er oppfylt</option>
        {egenDefinertSvarIndex &&
          isFlerValg(form.values.sporsmalType) &&
          form.values.svarAlternativer.length > 1 && (
            <option value={EKonsekvensType.OPPFYLT_NAR_ALLE_SVAR_ER_VALGT}>
              Suksesskriteriet er Oppfylt kun dersom etterleveren velger alle valg
            </option>
          )}
        <option value={EKonsekvensType.IKKE_OPPFYLT}>Suksesskriteriet er ikke oppfylt</option>
        {!suksesskriterium.deaktiverteSuksesskriterieStatus.includes(
          ESuksesskriterieStatus.IKKE_RELEVANT
        ) && (
          <option value={EKonsekvensType.IKKE_RELEVANT}>Suksesskriteriet er ikke relevant</option>
        )}
      </Select>
    )}
  </Field>
)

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
