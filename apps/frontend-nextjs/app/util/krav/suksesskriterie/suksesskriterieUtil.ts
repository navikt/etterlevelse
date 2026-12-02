import { FieldArrayRenderProps, getIn } from 'formik'
import { ISuksesskriterie } from '@/constants/krav/kravConstants'

export const feilmelding = (
  fieldArrayRenderProps: FieldArrayRenderProps,
  index: number,
  felt: keyof ISuksesskriterie
): string | undefined =>
  fieldArrayRenderProps.form.submitCount > 0
    ? getIn(fieldArrayRenderProps.form.errors, `suksesskriterier[${index}].${felt}`)
    : undefined

export const flytFelter: (keyof ISuksesskriterie)[] = [
  'oppfyltStatusFlyt',
  'ikkeOppfyltStatusFlyt',
  'ikkeRelevantStatusFlyt',
  'hopperOverTilSuksesskriterieIndexForOppfyltFlyt',
  'hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt',
  'hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt',
]
