'use client'

import { Accordion, Alert, Heading } from '@navikt/ds-react'
import moment from 'moment'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { FunctionComponent, useContext, useEffect, useState } from 'react'
import { getRisikoscenarioByPvkDokumentId } from '@/api/risikoscenario/risikoscenarioApi'
import { getTiltakByPvkDokumentId } from '@/api/tiltak/tiltakApi'
import { IPageResponse } from '@/constants/commonConstants'
import { IPvkDokument } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import {
  ERisikoscenarioType,
  IRisikoscenario,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'
import { ITiltak } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/tiltak/tiltakConstants'
import { IKravReference, TKravQL } from '@/constants/krav/kravConstants'
import { IVurdering } from '@/constants/pvoTilbakemelding/pvoTilbakemeldingConstants'
import { UserContext } from '@/provider/user/userProvider'
import { risikoscenarioUrl } from '@/routes/risikoscenario/risikoscenarioRoutes'
import NyttInnholdTag from '../common/NyttInnholdTag'
import { KravRisikoscenarioOvrigeRisikoscenarierLink } from '../common/kravRisikoscenarioOvrigeRisikoscenarierLink'
import { KravRisikoscenarioReadMore } from '../common/kravRisikoscenarioReadMore'
import KravRisikoscenarioAccordionContentReadOnly from './kravRisikoscenarioAccordionContentReadOnly'

type TProps = {
  krav: TKravQL
  pvkDokument: IPvkDokument
  previousVurdering?: IVurdering
}

const KravRisikoscenarioReadOnly: FunctionComponent<TProps> = ({
  krav,
  pvkDokument,
  previousVurdering,
}) => {
  const [alleRisikoscenarioer, setAlleRisikoscenarioer] = useState<IRisikoscenario[]>([])
  const [risikoscenarioForKrav, setRisikoscenarioForKrav] = useState<IRisikoscenario[]>([])
  const [tiltakList, setTiltakList] = useState<ITiltak[]>([])

  const [openAccordion, setOpenAccordion] = useState<string[]>([])
  const queryParams = useSearchParams()
  const risikoscenarioId: string | null = queryParams.get('risikoscenario')

  const pathName = usePathname()
  const user = useContext(UserContext)
  const router = useRouter()

  useEffect(() => {
    ;(async () => {
      if (pvkDokument && krav) {
        await getRisikoscenarioByPvkDokumentId(pvkDokument.id, ERisikoscenarioType.ALL).then(
          (response: IPageResponse<IRisikoscenario>) => {
            setAlleRisikoscenarioer(response.content)

            setRisikoscenarioForKrav(
              response.content.filter(
                (risikoscenario: IRisikoscenario) =>
                  !risikoscenario.generelScenario &&
                  risikoscenario.relevanteKravNummer.filter(
                    (relevantekrav: IKravReference) =>
                      relevantekrav.kravNummer === krav.kravNummer &&
                      relevantekrav.kravVersjon === krav.kravVersjon
                  ).length > 0
              )
            )
          }
        )

        await getTiltakByPvkDokumentId(pvkDokument.id).then((response: IPageResponse<ITiltak>) => {
          setTiltakList(response.content)
        })
      }
    })()
  }, [krav, pvkDokument])

  useEffect(() => {
    ;(async () => {
      if (risikoscenarioId && !openAccordion.includes(risikoscenarioId)) {
        setOpenAccordion([...openAccordion, risikoscenarioId])

        setTimeout(() => {
          const accordionItem = document.getElementById(risikoscenarioId)
          if (accordionItem) {
            accordionItem.scrollIntoView({ behavior: 'smooth' })
            accordionItem.focus()
          }
        }, 200)
      }
    })()
  }, [risikoscenarioId])

  return (
    <div className='w-full'>
      <KravRisikoscenarioReadMore defaultOpen={risikoscenarioForKrav.length === 0} />
      <Heading size='small' level='3' className='mb-2 mt-5'>
        Risikoscenarioer
      </Heading>

      <div className='mt-5'>
        {risikoscenarioForKrav.length === 0 && (
          <Alert variant='info' className='mb-5'>
            Foreløpig finnes det ingen risikoscenarioer tilknyttet dette kravet.
          </Alert>
        )}

        <div className='mb-5'>
          <Accordion>
            {risikoscenarioForKrav.map((risikoscenario: IRisikoscenario, index: number) => {
              const hasNewScenarioContent =
                user.isPersonvernombud() &&
                !!previousVurdering?.sendtDato &&
                moment(risikoscenario.changeStamp.lastModifiedDate).isAfter(
                  previousVurdering.sendtDato
                )

              const hasNewTiltakContent =
                user.isPersonvernombud() &&
                !!previousVurdering?.sendtDato &&
                tiltakList
                  .filter((tiltak: ITiltak) => risikoscenario.tiltakIds.includes(tiltak.id))
                  .some((tiltak: ITiltak) =>
                    moment(tiltak.changeStamp.lastModifiedDate).isAfter(previousVurdering.sendtDato)
                  )

              const hasNewContent = hasNewScenarioContent || hasNewTiltakContent

              return (
                <Accordion.Item
                  open={openAccordion.includes(risikoscenario.id)}
                  id={risikoscenario.id}
                  key={`${index}_${risikoscenario.navn}`}
                  onOpenChange={(open: boolean) => {
                    if (open) {
                      setOpenAccordion([...openAccordion, risikoscenario.id])
                      router.push(risikoscenarioUrl(risikoscenario.id), { scroll: false })
                    } else {
                      setOpenAccordion(openAccordion.filter((id) => id !== risikoscenario.id))
                      router.push(pathName, { scroll: false })
                    }
                  }}
                >
                  <Accordion.Header id={risikoscenario.id} className='sticky top-0 z-1 bg-white'>
                    <div>{risikoscenario.navn}</div>
                    {hasNewContent && (
                      <div className='mt-2'>
                        <NyttInnholdTag />
                      </div>
                    )}
                  </Accordion.Header>
                  <Accordion.Content>
                    <div className='min-w-0'>
                      <KravRisikoscenarioAccordionContentReadOnly
                        risikoscenario={risikoscenario}
                        alleRisikoscenarioer={alleRisikoscenarioer}
                        tiltakList={tiltakList}
                        previousVurdering={previousVurdering}
                        etterlevelseDokumentasjonId={pvkDokument.etterlevelseDokumentId}
                      />
                    </div>
                  </Accordion.Content>
                </Accordion.Item>
              )
            })}
          </Accordion>
        </div>

        <KravRisikoscenarioOvrigeRisikoscenarierLink pvkDokument={pvkDokument} pvoLink />
      </div>
    </div>
  )
}

export default KravRisikoscenarioReadOnly
