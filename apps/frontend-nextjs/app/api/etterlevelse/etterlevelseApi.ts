'use client'

import axios from 'axios'
import { useEffect, useState } from 'react'
import { versionParam } from '@/api/optimisticLocking/optimisticLockingApi'
import { IPageResponse } from '@/constants/commonConstants'
import {
  EEtterlevelseStatus,
  ESuksesskriterieStatus,
  IEtterlevelse,
} from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import { IKrav, ISuksesskriterie, TKravId } from '@/constants/krav/kravConstants'
import { env } from '@/util/env/env'

const getEtterlevelse = async (id: string) => {
  return (await axios.get<IEtterlevelse>(`${env.backendBaseUrl}/etterlevelse/${id}`)).data
}

export const getEtterlevelserByKravNumberKravVersion = async (
  kravNummer: number,
  kravVersjon: number
) => {
  return (
    await axios.get<IPageResponse<IEtterlevelse>>(
      `${env.backendBaseUrl}/etterlevelse/kravnummer/${kravNummer}/${kravVersjon}`
    )
  ).data
}

export const getEtterlevelserByEtterlevelseDokumentasjonIdKravNumber = async (
  etterlevelseDokumentasjonId: string,
  kravNummer: number
) => {
  return (
    await axios.get<IPageResponse<IEtterlevelse>>(
      `${env.backendBaseUrl}/etterlevelse/etterlevelseDokumentasjon/${etterlevelseDokumentasjonId}/${kravNummer}`
    )
  ).data
}

export const deleteEtterlevelse = async (id: string, reason: string, version?: number) => {
  return (
    await axios.delete<IEtterlevelse>(
      `${env.backendBaseUrl}/etterlevelse/${id}?comment=${reason}${versionParam(version)}`
    )
  ).data
}

export const createEtterlevelse = async (etterlevelse: IEtterlevelse) => {
  const dto = etterlevelseToEtterlevelseDto(etterlevelse)
  return (await axios.post<IEtterlevelse>(`${env.backendBaseUrl}/etterlevelse`, dto)).data
}

export const updateEtterlevelse = async (etterlevelse: IEtterlevelse) => {
  const dto = etterlevelseToEtterlevelseDto(etterlevelse)
  return (
    await axios.put<IEtterlevelse>(`${env.backendBaseUrl}/etterlevelse/${etterlevelse.id}`, dto)
  ).data
}

export const useEtterlevelse = (id?: string, behandlingId?: string, kravId?: TKravId) => {
  const isCreateNew = id === 'ny'
  const [data, setData] = useState<IEtterlevelse | undefined>(
    isCreateNew
      ? mapEtterlevelseToFormValue({
          behandlingId,
          kravVersjon: kravId?.kravVersjon,
          kravNummer: kravId?.kravNummer,
        })
      : undefined
  )

  useEffect(() => {
    if (id && !isCreateNew) {
      getEtterlevelse(id).then(setData)
    }
  }, [id])

  return [data, setData] as [IEtterlevelse | undefined, (k: IEtterlevelse) => void]
}

function etterlevelseToEtterlevelseDto(etterlevelse: IEtterlevelse) {
  const dto = {
    ...etterlevelse,
  } as any
  delete dto.changeStamp
  return dto
}

export const mapEtterlevelseToFormValue = (
  etterlevelse: Partial<IEtterlevelse>,
  krav?: IKrav
): IEtterlevelse => {
  const suksesskriterieBegrunnelser = (etterlevelse.suksesskriterieBegrunnelser || []).map(
    (begrunnelse) => ({
      ...begrunnelse,
      hoppetOverPgaKontrollertFlylt: begrunnelse.hoppetOverPgaKontrollertFlylt ?? false,
    })
  )

  if (krav) {
    krav.suksesskriterier.forEach((suksesskriterium: ISuksesskriterie) => {
      const suksesskriteriumBegrunnelse = suksesskriterieBegrunnelser.find(
        (begrunnelse) => begrunnelse.suksesskriterieId === suksesskriterium.id
      )
      if (suksesskriteriumBegrunnelse) {
        suksesskriteriumBegrunnelse.behovForBegrunnelse = suksesskriterium.behovForBegrunnelse
      } else {
        suksesskriterieBegrunnelser.push({
          suksesskriterieId: suksesskriterium.id,
          behovForBegrunnelse: suksesskriterium.behovForBegrunnelse,
          begrunnelse: '',
          suksesskriterieStatus: ESuksesskriterieStatus.IKKE_PAABEGYNT,
          veiledning: false,
          veiledningsTekst: '',
          veiledningsTekst2: '',
          hoppetOverPgaKontrollertFlylt: false,
        })
      }
    })
  }

  return {
    id: etterlevelse.id || '',
    behandlingId: etterlevelse.behandlingId || '',
    etterlevelseDokumentasjonId: etterlevelse.etterlevelseDokumentasjonId || '',
    kravNummer: etterlevelse.kravNummer || 0,
    kravVersjon: etterlevelse.kravVersjon || 0,
    changeStamp: etterlevelse.changeStamp || { lastModifiedDate: '', lastModifiedBy: '' },
    suksesskriterieBegrunnelser: suksesskriterieBegrunnelser,
    version: etterlevelse.version ?? -1,
    etterleves: etterlevelse.etterleves || false,
    statusBegrunnelse: etterlevelse.statusBegrunnelse || '',
    dokumentasjon: etterlevelse.dokumentasjon || [],
    fristForFerdigstillelse: etterlevelse.fristForFerdigstillelse || '',
    status: etterlevelse.status || EEtterlevelseStatus.UNDER_REDIGERING,
    ikkeBehovForRevurdering: etterlevelse.ikkeBehovForRevurdering || false,
    endretInnholdDato: etterlevelse.endretInnholdDato || '',
  }
}
