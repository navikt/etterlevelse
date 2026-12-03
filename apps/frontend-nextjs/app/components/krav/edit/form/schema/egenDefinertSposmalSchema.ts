import * as yup from 'yup'
import { ESporsmalType } from '@/constants/krav/kravConstants'
import { isFlerValg } from '@/util/krav/suksesskriterie/egenDefinertUtil'

const konsekvensFeilmelding =
  'Du må velge hvilken konsekvens svaret vil ha for oppfyllelse av suksesskriteriet'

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
    then: (schema) => schema.required(konsekvensFeilmelding),
    otherwise: (schema) => schema.notRequired(),
  }),
  konsekvensVedNei: yup.string().when('sporsmalType', {
    is: ESporsmalType.JA_NEI,
    then: (schema) => schema.required(konsekvensFeilmelding),
    otherwise: (schema) => schema.notRequired(),
  }),
  svarAlternativer: yup.array().when('sporsmalType', {
    is: isFlerValg,
    then: (schema) =>
      schema
        .of(
          yup.object({
            egenDefinertSvar: yup
              .string()
              .trim()
              .required('Du må fylle ut svaret som etterlever kan velge'),
            konsekvensAvSvar: yup.string().required(konsekvensFeilmelding),
          })
        )
        .min(2, 'Du må legge inn minst to svar som etterlever kan velge'),
    otherwise: (schema) => schema.notRequired(),
  }),
})
