import * as yup from 'yup'
import { ESuksesskriterieStatus } from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import {
  EKonsekvensType,
  EKravStatus,
  ESporsmalType,
  ESuksesskriteriumFlyt,
  IEgenDefinertSporsmal,
  IEgenDefinertSvar,
} from '@/constants/krav/kravConstants'
import { isFlerValg } from '@/util/krav/suksesskriterie/egenDefinertUtil'

type TTestContext = yup.TestContext & { from?: { value: { status?: EKravStatus } }[] }

const isKravAktiv = (context: yup.TestContext): boolean =>
  (context as TTestContext).from?.at(-1)?.value?.status === EKravStatus.AKTIV

const isFlytValgt = (flyt?: ESuksesskriteriumFlyt): boolean =>
  !!flyt && flyt !== ESuksesskriteriumFlyt.UNDEFINED

const flytCheck = (name: string, message: string) =>
  yup.string().test({
    name,
    message,
    test: function (flyt) {
      return !isKravAktiv(this) || isFlytValgt(flyt as ESuksesskriteriumFlyt)
    },
  })

const isIkkeRelevantDeaktivert = (context: yup.TestContext): boolean =>
  ((context.parent.deaktiverteSuksesskriterieStatus || []) as ESuksesskriterieStatus[]).includes(
    ESuksesskriterieStatus.IKKE_RELEVANT
  )

const hopperOverTilCheck = (
  name: string,
  flytFelt: 'oppfyltStatusFlyt' | 'ikkeOppfyltStatusFlyt' | 'ikkeRelevantStatusFlyt'
) =>
  yup
    .number()
    .nullable()
    .test({
      name,
      message: 'Du må velge hvilket suksesskriterium som etterlever skal sendes til',
      test: function (hopperOverTilIndex) {
        if (!isKravAktiv(this)) return true
        if (flytFelt === 'ikkeRelevantStatusFlyt' && isIkkeRelevantDeaktivert(this)) return true
        if (this.parent[flytFelt] !== ESuksesskriteriumFlyt.GA_OVER_NOEN_SUKSESSKRITERIER) {
          return true
        }
        return hopperOverTilIndex !== null && hopperOverTilIndex !== undefined
      },
    })

const flerValgSvarAlternativer = (sporsmal: IEgenDefinertSporsmal): IEgenDefinertSvar[] =>
  isFlerValg(sporsmal.sporsmalType) ? sporsmal.svarAlternativer || [] : []

const manglerKonsekvens = (sporsmal: IEgenDefinertSporsmal): boolean => {
  const svarAlternativer = flerValgSvarAlternativer(sporsmal)
  const erLåst = svarAlternativer.some(
    (svar) => svar.konsekvensAvSvar === EKonsekvensType.OPPFYLT_NAR_ALLE_SVAR_ER_VALGT
  )
  return !erLåst && svarAlternativer.some((svar) => !svar.konsekvensAvSvar)
}

const alleSvarHarIngenKonsekvens = (sporsmal: IEgenDefinertSporsmal): boolean => {
  if (sporsmal.sporsmalType === ESporsmalType.JA_NEI) {
    return (
      sporsmal.konsekvensVedJa === EKonsekvensType.INGEN_KONSEKVENS &&
      sporsmal.konsekvensVedNei === EKonsekvensType.INGEN_KONSEKVENS
    )
  }
  const svarAlternativer = flerValgSvarAlternativer(sporsmal)
  return (
    svarAlternativer.length > 0 &&
    svarAlternativer.every((svar) => svar.konsekvensAvSvar === EKonsekvensType.INGEN_KONSEKVENS)
  )
}

const suksesskriteriumCheck = yup.object({
  navn: yup.string().test({
    name: 'suksesskriteriumNavnCheck',
    message: 'Suksesskriteriet må ha en tittel',
    test: function (navn) {
      return !isKravAktiv(this) || !!navn
    },
  }),
  oppfyltStatusFlyt: flytCheck(
    'oppfyltStatusFlytCheck',
    'Du må velge konsekvens for flyt når suksesskriterium settes til Oppfylt'
  ),
  ikkeOppfyltStatusFlyt: flytCheck(
    'ikkeOppfyltStatusFlytCheck',
    'Du må velge konsekvens for flyt når suksesskriterium settes til Ikke oppfylt'
  ),
  ikkeRelevantStatusFlyt: yup.string().test({
    name: 'ikkeRelevantStatusFlytCheck',
    message: 'Du må velge konsekvens for flyt når suksesskriterium settes til Ikke relevant',
    test: function (flyt) {
      return (
        !isKravAktiv(this) ||
        isIkkeRelevantDeaktivert(this) ||
        isFlytValgt(flyt as ESuksesskriteriumFlyt)
      )
    },
  }),
  hopperOverTilSuksesskriterieIndexForOppfyltFlyt: hopperOverTilCheck(
    'hopperOverTilSuksesskriterieIndexForOppfyltFlytCheck',
    'oppfyltStatusFlyt'
  ),
  hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt: hopperOverTilCheck(
    'hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlytCheck',
    'ikkeOppfyltStatusFlyt'
  ),
  hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt: hopperOverTilCheck(
    'hopperOverTilSuksesskriterieIndexForIkkeRelevantFlytCheck',
    'ikkeRelevantStatusFlyt'
  ),
  egenDefinertSporsmaler: yup.array().test({
    name: 'egenDefinertSporsmalerTest',
    test: function (sporsmaler) {
      const egenDefinertSporsmaler = (sporsmaler || []) as IEgenDefinertSporsmal[]

      if (egenDefinertSporsmaler.some(manglerKonsekvens)) {
        return this.createError({
          message:
            'Du må redigere alle spørsmål, og velge på nytt hva enkelte svar vil ha å si for hvorvidt suksesskriterier er oppfylt.',
        })
      }

      if (egenDefinertSporsmaler.some(alleSvarHarIngenKonsekvens)) {
        return this.createError({
          message:
            'Du må redigere alle spørsmål, og velge på nytt hva enkelte svar vil ha å si for hvorvidt suksesskriterier er oppfylt.',
        })
      }

      return true
    },
  }),
})

export const suksesskriterierCheck = yup
  .array()
  .of(suksesskriteriumCheck)
  .test({
    name: 'suksesskriterierCheck',
    message: 'Kravet må ha minst ett suksesskriterium',
    test: function (suksesskriterier) {
      return this.parent.status !== EKravStatus.AKTIV || (suksesskriterier || []).length > 0
    },
  })
