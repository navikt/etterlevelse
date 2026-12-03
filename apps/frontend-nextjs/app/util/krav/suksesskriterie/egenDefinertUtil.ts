import { ESporsmalType } from '@/constants/krav/kravConstants'

export const isFlerValg = (sporsmalType?: ESporsmalType): boolean =>
  sporsmalType === ESporsmalType.FLER_VALG_MED_ET_SVAR ||
  sporsmalType === ESporsmalType.FLER_VALG_MED_FLERE_SVAR
