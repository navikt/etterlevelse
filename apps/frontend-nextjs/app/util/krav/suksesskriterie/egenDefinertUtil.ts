import { ESporsmalType } from '@/constants/krav/kravConstants'

export const isFlerValg = (sporsmalType?: ESporsmalType): boolean =>
  sporsmalType === ESporsmalType.FLER_VALG_MED_ET_SVAR ||
  sporsmalType === ESporsmalType.FLER_VALG_MED_FLERE_SVAR

export const sporsmalTypeView = (sporsmalType: ESporsmalType) => {
  switch (sporsmalType) {
    case ESporsmalType.JA_NEI:
      return 'Ja/Nei svar'
    case ESporsmalType.FLER_VALG_MED_ET_SVAR:
      return 'Egendefinert, kun ett svar tillatt'
    case ESporsmalType.FLER_VALG_MED_FLERE_SVAR:
      return 'Egendefinert, flere svar tillatt'
    default:
      return ''
  }
}
