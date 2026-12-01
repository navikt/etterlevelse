import { IChangeStamp, IDomainObject, TOr, TReplace } from '@/constants/commonConstants'
import { ICode, IRegelverk } from '@/constants/kodeverk/kodeverkConstants'
import { IBegrep } from '../behandlingskatalogen/behandlingskatalogConstants'
import {
  EEtterlevelseStatus,
  ESuksesskriterieStatus,
  TEtterlevelseQL,
} from '../etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import {
  IVarslingsadresse,
  TVarslingsadresseQL,
} from '../teamkatalogen/varslingsadresse/varslingsadresseConstants'

export enum EKravTab {
  KRAV = 'Hvordan å etterleve?',
  DOKUMENTASJON = 'Dokumentasjon',
  ETTERLEVER = 'Hvordan har andre gjort det?',
  TILBAKEMELDINGER = 'Spør kraveier',
}

export enum EKravStatus {
  UTKAST = 'UTKAST',
  AKTIV = 'AKTIV',
  UTGAATT = 'UTGAATT',
}

export interface IKrav extends IDomainObject {
  id: string
  kravNummer: number
  kravVersjon: number
  navn: string
  beskrivelse: string
  hensikt: string
  utdypendeBeskrivelse: string
  versjonEndringer: string
  dokumentasjon: string[]
  implementasjoner: string
  notat?: string
  varselMelding?: string
  prioriteringsId?: number
  begrepIder: string[]
  varslingsadresser: IVarslingsadresse[]
  rettskilder: string[]
  tagger: string[]
  regelverk: IRegelverk[]
  avdeling?: ICode
  underavdeling?: ICode
  relevansFor: ICode[]
  status: EKravStatus
  suksesskriterier: ISuksesskriterie[]
  tema?: string
  nyKravVersjon: boolean
  kravIdRelasjoner: string[]
  aktivertDato: string
}

export interface ISuksesskriterie {
  id: number
  navn: string
  beskrivelse?: string
  behovForBegrunnelse: boolean
  deaktiverteSuksesskriterieStatus: ESuksesskriterieStatus[]
  oppfyltStatusFlyt: ESuksesskriteriumFlyt
  hopperOverTilSuksesskriterieIndexForOppfyltFlyt?: number
  ikkeOppfyltStatusFlyt: ESuksesskriteriumFlyt
  hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt?: number
  ikkeRelevantStatusFlyt: ESuksesskriteriumFlyt
  hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt?: number
}

export enum ESuksesskriteriumFlyt {
  UNDEFINED = 'UNDEFINED',
  INGEN_KONSEKVENS = 'INGEN_KONSEKVENS',
  GA_OVER_NOEN_SUKSESSKRITERIER = 'GA_OVER_NOEN_SUKSESSKRITERIER',
  GA_OVER_RESTERENDE_SUKSESSKRITERIER = 'GA_OVER_RESTERENDE_SUKSESSKRITERIER',
}

export type TKravQL = TReplace<
  IKrav,
  {
    etterlevelser: TEtterlevelseQL[]
    varslingsadresserQl: TVarslingsadresseQL[]
    begreper: IBegrep[]
    kravRelasjoner: IKrav[]
    prioriteringsId: number
  }
>

export interface IKravVersjon {
  kravNummer: string | number
  kravVersjon: string | number
  kravStatus: string
  kravId: string
  kravNavn?: string
}

export type TKravIdParams = TOr<{ kravId?: string }, { kravNummer: string; kravVersjon: string }>
export type TKravId = TOr<{ kravId?: string }, { kravNummer: number; kravVersjon: number }>

export type TKravViewInfoProps = {
  krav: TKravQL
}

export type TKravFilters = {
  relevans?: string[]
  nummer?: number
  etterlevelseDokumentasjonId?: string
  underavdeling?: string
  lov?: string
  status?: string[]
  lover?: string[]
  tagger?: string[]
  gjeldendeKrav?: boolean
  sistRedigert?: number
  pageNumber?: number
  pageSize?: number
}

export type TKravEtterlevelseData = {
  kravNummer: number
  kravVersjon: number
  navn: string
  status: EKravStatus
  etterlevelseId?: string
  etterleves: boolean
  changeStamp: IChangeStamp
  frist?: string
  varselMelding?: string
  prioriteringsId?: number
  etterlevelseStatus?: EEtterlevelseStatus
  etterlevelseIkkeBehovForRevurdering?: boolean
  suksesskriterier: ISuksesskriterie[]
  gammelVersjon?: boolean
  etterlevelseChangeStamp?: IChangeStamp
  isIrrelevant?: boolean
  aktivertDato: string
  tagger: string[]
}

export interface IKravReference {
  navn: string
  kravNummer: number
  kravVersjon: number
  temaCode: string
}
