'use client'

import { Tabs } from '@navikt/ds-react'
import { FunctionComponent, useState } from 'react'
import { KravEtterlevelser } from '@/components/krav/kravPage/kravMainContent/kravTabMeny/kravEtterlevelse/kravEtterlevelse'
import { KravTilbakemeldinger } from '@/components/krav/kravPage/kravMainContent/kravTabMeny/kravTilbakemelding/kravTilbakemelding'
import { EKravTab, IKravVersjon, TKravQL } from '@/constants/krav/kravConstants'
import { useQueryParam } from '@/util/hooks/customHooks/customHooks'
import { KravView } from './kravView/kravView'

type TSection = 'krav' | 'etterlevelser' | 'tilbakemeldinger'

type TProps = {
  krav: TKravQL
  kravLoading: boolean
  alleKravVersjonerUtenUtkast: IKravVersjon[]
}

export const KravTabMeny: FunctionComponent<TProps> = ({
  krav,
  kravLoading,
  alleKravVersjonerUtenUtkast: alleKravVersjoner,
}) => (
  <KravTabMenyContent
    krav={krav}
    kravLoading={kravLoading}
    alleKravVersjonerUtenUtkast={alleKravVersjoner}
  />
)

const KravTabMenyContent: FunctionComponent<TProps> = ({
  krav,
  kravLoading,
  alleKravVersjonerUtenUtkast: alleKravVersjoner,
}) => {
  const tilbakemeldingId = useQueryParam('tilbakemeldingId')
  const etterlevelserLoading: boolean = kravLoading
  const [tab, setTab] = useState<TSection>(
    tilbakemeldingId !== undefined && tilbakemeldingId !== '' ? 'tilbakemeldinger' : 'krav'
  )

  return (
    <div className='w-full'>
      <Tabs defaultValue={tab} onChange={(section: string) => setTab(section as TSection)}>
        <Tabs.List>
          <Tabs.Tab value='krav' label={EKravTab.KRAV} />
          <Tabs.Tab value='etterlevelser' label={EKravTab.ETTERLEVER} />
          <Tabs.Tab value='tilbakemeldinger' label={EKravTab.TILBAKEMELDINGER} />
        </Tabs.List>
        <Tabs.Panel value='krav'>
          <KravView krav={krav} />
        </Tabs.Panel>
        <Tabs.Panel value='etterlevelser'>
          <KravEtterlevelser loading={etterlevelserLoading} krav={krav} />
        </Tabs.Panel>
        <Tabs.Panel value='tilbakemeldinger'>
          <KravTilbakemeldinger krav={krav} alleKravVersjoner={alleKravVersjoner} />
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
