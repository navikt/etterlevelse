'use client'

import { FileTextIcon } from '@navikt/aksel-icons'
import { Button, Heading, Label, Tabs } from '@navikt/ds-react'
import { usePathname } from 'next/navigation'
import {
  Dispatch,
  FunctionComponent,
  RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import AccordianAlertModal from '@/components/common/accordianAlertModal'
import { Markdown } from '@/components/common/markdown/markdown'
import { UnsavedChangesGuard } from '@/components/common/unsavedChangesGuard/unsavedChangesGuard'
import { KravInfoView } from '@/components/krav/kravPage/kravInfoView/kravViewInfo'
import KravRisikoscenarioGodkjentAccordianList from '@/components/risikoscenario/kravSpesifikk/KravRisikoscenarioGodkjentAccordianList'
import KravRisikoscenarioer from '@/components/risikoscenario/kravSpesifikk/kravRisikoscenarioer'
import KravRisikoscenarioReadOnly from '@/components/risikoscenario/readOnly/KravRisikoscenarioReadOnly'
import { IEtterlevelse } from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import { IEtterlevelseMetadata } from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseMetadataConstants'
import { TEtterlevelseDokumentasjonQL } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonConstants'
import {
  EPvkDokumentStatus,
  IPvkDokument,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import { IKrav, IKravVersjon, TKravQL } from '@/constants/krav/kravConstants'
import { IVurdering } from '@/constants/pvoTilbakemelding/pvoTilbakemeldingConstants'
import { UserContext } from '@/provider/user/userProvider'
import {
  isReadOnlyPvkStatus,
  skalHaPvkDokument,
} from '@/util/etterlevelseDokumentasjon/pvkDokument/pvkDokumentUtils'
import EditNotatfelt from '../../etterlevelseMetadata/editNotatfelt'
import Svarhistorikk from './svarhistorikk'

type TProps = {
  krav: TKravQL
  pvkDokument?: IPvkDokument
  etterlevelseMetadata: IEtterlevelseMetadata
  setEtterlevelseMetadata: Dispatch<React.SetStateAction<IEtterlevelseMetadata>>
  alleKravVersjoner: IKravVersjon[]
  setIsPreview: (state: boolean) => void
  setIsPvkTabActive: (state: boolean) => void
  etterlevelseDokumentasjon?: TEtterlevelseDokumentasjonQL
  previousVurdering?: IVurdering
  tidligereEtterlevelser?: IEtterlevelse[]
  forrigeKrav?: IKrav
  apneSvarhistorikkRef?: RefObject<(() => void) | null>
}

const EtterlevelseSidePanel: FunctionComponent<TProps> = ({
  krav,
  pvkDokument,
  etterlevelseMetadata,
  setEtterlevelseMetadata,
  alleKravVersjoner,
  setIsPreview,
  setIsPvkTabActive,
  etterlevelseDokumentasjon,
  previousVurdering,
  tidligereEtterlevelser,
  forrigeKrav,
  apneSvarhistorikkRef,
}) => {
  const user = useContext(UserContext)
  const forrigeEtterlevelse = forrigeKrav
    ? tidligereEtterlevelser?.find(
        (etterlevelse) => etterlevelse.kravVersjon === forrigeKrav.kravVersjon
      )
    : undefined
  const versjonerUtenDokumentasjon = forrigeKrav
    ? alleKravVersjoner
        .map((versjon) => Number(versjon.kravVersjon))
        .filter((versjon) => versjon > forrigeKrav.kravVersjon && versjon < krav.kravVersjon)
        .sort((a, b) => a - b)
    : []
  const [isNotatModalOpen, setIsNotatModalOpen] = useState<boolean>(false)
  const [activeTab, setActiveTab] = useState<string>('mer')
  const [selectedTab, setSelectedTab] = useState<string>('')
  const [isUnsaved, setIsUnsaved] = useState<boolean>(false)
  const [isPvkFormActive, setIsPvkFormActive] = useState<boolean>(false)
  const formRef: RefObject<any> = useRef(undefined)
  const svarhistorikkTabRef = useRef<HTMLButtonElement>(null)
  const pathName = usePathname()

  const velgFane = (tabValue: string): boolean => {
    if (formRef.current?.dirty) {
      setSelectedTab(tabValue)
      setIsUnsaved(true)
      return false
    }
    setIsPvkFormActive(false)
    setActiveTab(tabValue)
    return true
  }

  useEffect(() => {
    if (!apneSvarhistorikkRef) return
    apneSvarhistorikkRef.current = () => {
      if (velgFane('svarhistorikk')) {
        requestAnimationFrame(() => svarhistorikkTabRef.current?.focus())
      }
    }
  })

  const userHasAccess = () => {
    return user.isAdmin() || etterlevelseDokumentasjon?.hasCurrentUserAccess || false
  }

  useEffect(() => {
    ;(async () => {
      if (
        pvkDokument &&
        skalHaPvkDokument(pvkDokument.pvkVurdering) &&
        krav.tagger.includes('Personvernkonsekvensvurdering')
      ) {
        setActiveTab('pvkDokumentasjon')
      }
    })()
  }, [pvkDokument])

  useEffect(() => {
    if (isPvkFormActive) {
      setIsPreview(true)
      setIsPvkTabActive(true)
    } else {
      setIsPreview(false)
      setIsPvkTabActive(false)
    }
  }, [isPvkFormActive])

  return (
    <div className='pl-4 border-l border-[#071a3636] w-full max-w-lg min-w-0'>
      <div className='sticky top-4'>
        <Tabs
          defaultValue='mer'
          value={activeTab}
          size='small'
          onChange={velgFane}
          // Hidden scroll buttons still take up space and push the first tab to the right
          className='[&_.aksel-tabs\_\_scroll-button--hidden]:hidden'
        >
          <Tabs.List>
            <Tabs.Tab
              className='whitespace-nowrap'
              value='mer'
              label={
                <Heading level='2' size='xsmall'>
                  Mer om kravet
                </Heading>
              }
            />
            {pvkDokument &&
              skalHaPvkDokument(pvkDokument.pvkVurdering) &&
              krav.tagger.includes('Personvernkonsekvensvurdering') && (
                <Tabs.Tab
                  className='whitespace-nowrap'
                  value='pvkDokumentasjon'
                  label={
                    <Heading level='2' size='xsmall'>
                      PVK-dokumentasjon
                    </Heading>
                  }
                />
              )}
            {forrigeKrav && (
              <Tabs.Tab
                ref={svarhistorikkTabRef}
                className='whitespace-nowrap'
                value='svarhistorikk'
                label={
                  <Heading level='2' size='xsmall'>
                    Svarhistorikk
                  </Heading>
                }
              />
            )}
            <Tabs.Tab
              value='notat'
              label={
                <Heading level='2' size='xsmall'>
                  Notat
                </Heading>
              }
            />
          </Tabs.List>
          <Tabs.Panel value='mer'>
            <div className='mt-2 p-4'>
              <KravInfoView krav={krav} alleKravVersjonerUtenUtkast={alleKravVersjoner} />
            </div>
          </Tabs.Panel>

          {pvkDokument && skalHaPvkDokument(pvkDokument.pvkVurdering) && (
            <Tabs.Panel className='overflow-auto h-[90vh]' value='pvkDokumentasjon'>
              <div className='mt-2 p-4 mb-52'>
                {userHasAccess() &&
                  pvkDokument &&
                  !isReadOnlyPvkStatus(pvkDokument.status) &&
                  pvkDokument.status !== EPvkDokumentStatus.GODKJENT_AV_RISIKOEIER && (
                    <KravRisikoscenarioer
                      krav={krav}
                      pvkDokument={pvkDokument}
                      setIsPvkFormActive={setIsPvkFormActive}
                      formRef={formRef}
                    />
                  )}

                {userHasAccess() &&
                  pvkDokument &&
                  pvkDokument.status === EPvkDokumentStatus.GODKJENT_AV_RISIKOEIER && (
                    <KravRisikoscenarioGodkjentAccordianList
                      krav={krav}
                      pvkDokument={pvkDokument}
                      previousVurdering={previousVurdering}
                    />
                  )}
                {(!userHasAccess() || (pvkDokument && isReadOnlyPvkStatus(pvkDokument.status))) && (
                  <KravRisikoscenarioReadOnly
                    krav={krav}
                    pvkDokument={pvkDokument}
                    previousVurdering={previousVurdering}
                  />
                )}
              </div>
            </Tabs.Panel>
          )}

          {forrigeKrav && (
            <Tabs.Panel className='overflow-auto h-[90vh]' value='svarhistorikk'>
              <div className='mt-2 p-4 mb-52'>
                <Svarhistorikk
                  forrigeKrav={forrigeKrav}
                  forrigeEtterlevelse={forrigeEtterlevelse}
                  gjeldendeSuksesskriterier={krav.suksesskriterier}
                  versjonerUtenDokumentasjon={versjonerUtenDokumentasjon}
                />
              </div>
            </Tabs.Panel>
          )}

          <Tabs.Panel className='overflow-auto h-[90vh]' value='notat'>
            <div className='mt-2 p-4'>
              <div className='flex justify-between mb-2.5'>
                <Label className='flex gap-1' size='medium'>
                  <FileTextIcon fontSize='1.5rem' aria-label='' aria-hidden />
                  Notat
                </Label>
                <Button variant='secondary' size='xsmall' onClick={() => setIsNotatModalOpen(true)}>
                  Rediger
                </Button>
              </div>

              <EditNotatfelt
                isOpen={isNotatModalOpen}
                setIsNotatfeltOpen={setIsNotatModalOpen}
                etterlevelseMetadata={etterlevelseMetadata}
                setEtterlevelseMetadata={setEtterlevelseMetadata}
              />

              <div className='wrap-break-word'>
                <Markdown source={etterlevelseMetadata.notater} />
              </div>
            </div>
          </Tabs.Panel>
        </Tabs>
      </div>

      <AccordianAlertModal
        isOpen={isUnsaved}
        setIsOpen={setIsUnsaved}
        formRef={formRef}
        customOnClick={() => {
          setActiveTab(selectedTab)
        }}
      />

      {isPvkFormActive && <UnsavedChangesGuard formRef={formRef} navigateUrl={pathName} />}
    </div>
  )
}

export default EtterlevelseSidePanel
