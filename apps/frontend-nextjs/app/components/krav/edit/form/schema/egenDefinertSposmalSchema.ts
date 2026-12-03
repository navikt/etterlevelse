import * as yup from 'yup'
import { ESporsmalType } from '@/constants/krav/kravConstants'

export const egenDefinertSporsmalSchema = yup.object({
  sporsmalType: yup
    .mixed<ESporsmalType>()
    .required('Du må velge hvilken type spørsmål etterlever skal besvare')
    .notOneOf(
      [ESporsmalType.UNDEFINED],
      'Du må velge hvilken type spørsmål etterlever skal besvare'
    ),
  sporsmal: yup.string().trim().required('Du må fylle ut spørsmålet som etterlever skal besvare'),
  konsekvensVedJa: yup.string().when('sporsmalType', {
    is: ESporsmalType.JA_NEI,
    then: (schema) =>
      schema.required(
        'Du må velge hvilken konsekvens svaret vil ha for oppfyllelse av suksesskriteriet'
      ),
    otherwise: (schema) => schema.notRequired(),
  }),
  konsekvensVedNei: yup.string().when('sporsmalType', {
    is: ESporsmalType.JA_NEI,
    then: (schema) =>
      schema.required(
        'Du må velge hvilken konsekvens svaret vil ha for oppfyllelse av suksesskriteriet'
      ),
    otherwise: (schema) => schema.notRequired(),
  }),
})
