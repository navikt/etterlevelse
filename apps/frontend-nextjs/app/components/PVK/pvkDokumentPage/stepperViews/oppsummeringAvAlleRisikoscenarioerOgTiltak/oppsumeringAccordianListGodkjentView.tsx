'use client'

import { Accordion, BodyLong, Label, LocalAlert, ReadMore } from '@navikt/ds-react'
import moment from 'moment'
import { useRouter, useSearchParams } from 'next/navigation'
import { FunctionComponent, RefObject, useEffect, useRef, useState } from 'react'
import NyttInnholdTag from '@/components/risikoscenario/common/NyttInnholdTag'
import RisikoscenarioView from '@/components/risikoscenario/common/RisikoscenarioView'
import { RisikoscenarioAccordianHeader } from '@/components/risikoscenario/common/risikoscenarioAccordionHeader'
import RisikoscenarioTag from '@/components/risikoscenario/common/risikoscenarioTag'
import { RisikoscenarioTiltakHeader } from '@/components/risikoscenario/common/risikoscenarioTiltakHeader'
import { TiltakViewWithIverksetting } from '@/components/tiltak/common/tiltakView'
import { IRisikoscenario } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'
import { ITiltak } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/tiltak/tiltakConstants'
import { IVurdering } from '@/constants/pvoTilbakemelding/pvoTilbakemeldingConstants'
import {
  pvkDokumentasjonTabFilterRisikoscenarioUrl,
  pvkDokumentasjonTabFilterUrl,
} from '@/routes/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensvurderingRoutes'
import {
  getKonsekvenssnivaaText,
  getSannsynlighetsnivaaText,
} from '@/util/risikoscenario/risikoscenarioUtils'

type TProps = {
  risikoscenarioList: IRisikoscenario[]
  allRisikoscenarioList: IRisikoscenario[]
  etterlevelseDokumentasjonId: string
  tiltakList: ITiltak[]
  setTiltakList: (state: ITiltak[]) => void
  noMarkdownCopyLinkButton?: boolean
  previousVurdering?: IVurdering
}

const OppsumeringAccordianListGodkjentView: FunctionComponent<TProps> = ({
  risikoscenarioList,
  allRisikoscenarioList,
  etterlevelseDokumentasjonId,
  tiltakList,
  setTiltakList,
  noMarkdownCopyLinkButton,
  previousVurdering,
}) => {
  const router = useRouter()
  const queryParams = useSearchParams()
  const accordionRef: RefObject<HTMLButtonElement | null> = useRef<HTMLButtonElement>(null)

  const steg: string | null = queryParams.get('steg')
  const risikoscenarioId: string | null = queryParams.get('risikoscenario')
  const tabQuery: string | null = queryParams.get('tab')
  const filterQuery: string | null = queryParams.get('filter')
  const [expandedReadMore, setExpandedReadMore] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (risikoscenarioId) {
      setTimeout(() => {
        const element: HTMLElement | null = document.getElementById(risikoscenarioId)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' })
        }
      }, 200)
    }
  }, [])

  const handleAccordionChange = (risikoscenarioId?: string): void => {
    if (risikoscenarioId) {
      router.push(
        pvkDokumentasjonTabFilterRisikoscenarioUrl(steg, tabQuery, filterQuery, risikoscenarioId),
        { scroll: false }
      )
      setTimeout(() => {
        if (accordionRef.current) {
          window.scrollTo({ top: accordionRef.current.offsetTop - 30, behavior: 'smooth' })
        }
      }, 200)
    } else {
      router.push(pvkDokumentasjonTabFilterUrl(steg, tabQuery, filterQuery), {
        scroll: false,
      })
    }
  }

  return (
    <div>
      <Accordion>
        {risikoscenarioList.map((risikoscenario: IRisikoscenario, index: number) => {
          const expanded = risikoscenarioId === risikoscenario.id

          const revurdertEffektCheck =
            risikoscenario.sannsynlighetsNivaaEtterTiltak === 0 ||
            risikoscenario.sannsynlighetsNivaaEtterTiltak === null ||
            risikoscenario.konsekvensNivaaEtterTiltak === 0 ||
            risikoscenario.konsekvensNivaaEtterTiltak === null

          const hasNewContent =
            !!previousVurdering &&
            (moment(risikoscenario.changeStamp.lastModifiedDate).isAfter(
              previousVurdering.sendtDato
            ) ||
              tiltakList
                .filter((tiltak: ITiltak) => risikoscenario.tiltakIds.includes(tiltak.id))
                .some((tiltak: ITiltak) =>
                  moment(tiltak.changeStamp.lastModifiedDate).isAfter(previousVurdering.sendtDato)
                ))

          return (
            <Accordion.Item
              id={risikoscenario.id}
              key={`${index}_${risikoscenario.id}`}
              open={expanded}
              onOpenChange={(open) => {
                handleAccordionChange(open ? risikoscenario.id : undefined)
              }}
            >
              <RisikoscenarioAccordianHeader
                risikoscenario={risikoscenario}
                ref={expanded ? accordionRef : undefined}
                hasNewContent={hasNewContent}
              />
              <Accordion.Content>
                <RisikoscenarioView
                  risikoscenario={risikoscenario}
                  etterlevelseDokumentasjonId={etterlevelseDokumentasjonId}
                  markdownCopyLinkButton={!noMarkdownCopyLinkButton}
                />
                <div className='mt-12'>
                  <RisikoscenarioTiltakHeader />
                  {risikoscenario.ingenTiltak && <BodyLong>Vi skal ikke ha tiltak.</BodyLong>}

                  {!risikoscenario.ingenTiltak && risikoscenario.tiltakIds.length !== 0 && (
                    <div className='mt-5'>
                      {risikoscenario.tiltakIds
                        .map((tiltakId: string) => tiltakList.find((t) => t.id === tiltakId))
                        .filter(
                          (tiltak: ITiltak | undefined): tiltak is ITiltak => tiltak !== undefined
                        )
                        .map((tiltak: ITiltak) => {
                          const isChangesMade =
                            (previousVurdering &&
                              moment(tiltak.changeStamp.lastModifiedDate).isAfter(
                                previousVurdering.sendtDato
                              )) ||
                            false

                          return (
                            <ReadMore
                              key={`${risikoscenario.id}_${tiltak.id}`}
                              header={
                                <>
                                  {tiltak.navn} &nbsp;&nbsp; {isChangesMade && <NyttInnholdTag />}
                                </>
                              }
                              className='mb-3'
                              open={expandedReadMore.has(risikoscenario.id + '_' + tiltak.id)}
                              onOpenChange={(open: boolean) => {
                                const id = risikoscenario.id + '_' + tiltak.id
                                setExpandedReadMore((prev) => {
                                  const newSet = new Set(prev)
                                  if (open) {
                                    newSet.add(id)
                                  } else {
                                    newSet.delete(id)
                                  }
                                  return newSet
                                })
                              }}
                            >
                              <TiltakViewWithIverksetting
                                tiltak={tiltak}
                                risikoscenarioList={allRisikoscenarioList}
                                tiltakList={tiltakList}
                                setTiltakList={setTiltakList}
                                etterlevelseDokumentasjonId={etterlevelseDokumentasjonId}
                              />
                            </ReadMore>
                          )
                        })}
                    </div>
                  )}

                  {!risikoscenario.ingenTiltak && risikoscenario.tiltakIds.length === 0 && (
                    <div className='mt-5'>
                      <LocalAlert className='mt-3' status='warning'>
                        <LocalAlert.Header>
                          <LocalAlert.Title>
                            Dere må legge inn tiltak under Identifisering av risikoscenarioer og
                            tiltak.
                          </LocalAlert.Title>
                        </LocalAlert.Header>
                      </LocalAlert>
                    </div>
                  )}

                  {!risikoscenario.ingenTiltak && (
                    <div className='mt-5'>
                      <Label>Antatt risikonivå etter gjennomførte tiltak </Label>

                      {revurdertEffektCheck && (
                        <LocalAlert className='mt-3' status='warning'>
                          <LocalAlert.Header>
                            <LocalAlert.Title>Dere må vurdere tiltakenes effekt</LocalAlert.Title>
                          </LocalAlert.Header>
                        </LocalAlert>
                      )}

                      {!revurdertEffektCheck && (
                        <div className='mt-3'>
                          <RisikoscenarioTag
                            level={risikoscenario.sannsynlighetsNivaaEtterTiltak}
                            text={getSannsynlighetsnivaaText(
                              risikoscenario.sannsynlighetsNivaaEtterTiltak
                            )}
                          />

                          <div className='mt-3'>
                            <RisikoscenarioTag
                              level={risikoscenario.konsekvensNivaaEtterTiltak}
                              text={getKonsekvenssnivaaText(
                                risikoscenario.konsekvensNivaaEtterTiltak
                              )}
                            />
                          </div>

                          {risikoscenario.nivaaBegrunnelseEtterTiltak !== '' && (
                            <BodyLong className='mt-3'>
                              {risikoscenario.nivaaBegrunnelseEtterTiltak}
                            </BodyLong>
                          )}

                          {risikoscenario.nivaaBegrunnelseEtterTiltak === '' && (
                            <LocalAlert status='warning' className='mt-3'>
                              <LocalAlert.Header>
                                <LocalAlert.Title>
                                  Dere må begrunne denne vurderingen av tiltakenes effekt.
                                </LocalAlert.Title>
                              </LocalAlert.Header>
                            </LocalAlert>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          )
        })}
      </Accordion>
    </div>
  )
}

export default OppsumeringAccordianListGodkjentView
