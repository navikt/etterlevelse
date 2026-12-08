'use client'

import { PencilIcon } from '@navikt/aksel-icons'
import { Accordion, Button, Modal, Tag } from '@navikt/ds-react'
import moment from 'moment'
import { useRouter, useSearchParams } from 'next/navigation'
import { FunctionComponent, RefObject, useEffect, useRef, useState } from 'react'
import { mapTiltakToFormValue, updateTiltak } from '@/api/tiltak/tiltakApi'
import AccordianAlertModal from '@/components/common/accordianAlertModal'
import { TiltakView } from '@/components/tiltak/common/tiltakView'
import TiltakForm from '@/components/tiltak/form/tiltakForm'
import {
  EPvkDokumentStatus,
  IPvkDokument,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensevurderingConstants'
import { IRisikoscenario } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'
import {
  ITiltak,
  filterTiltakList,
} from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/tiltak/tiltakConstants'
import {
  pvkDokumentasjonTabFilterTiltakUrl,
  pvkDokumentasjonTabFilterUrl,
} from '@/routes/etterlevelseDokumentasjon/personvernkonsekvensevurdering/personvernkonsekvensvurderingRoutes'
import IverksattTiltakForm from '../form/iverksattTiltakForm'

type TProps = {
  pvkDokument: IPvkDokument
  tiltakList: ITiltak[]
  setTiltakList: (state: ITiltak[]) => void
  filteredTiltakList: ITiltak[]
  setFilteredTiltakList: (state: ITiltak[]) => void
  tiltakFilter: string
  risikoscenarioList: IRisikoscenario[]
  formRef: RefObject<any>
}

type TContentProps = {
  tiltak: ITiltak
  pvkDokument: IPvkDokument
  tiltakList: ITiltak[]
  setTiltakList: (state: ITiltak[]) => void
  filteredTiltakList: ITiltak[]
  setFilteredTiltakList: (state: ITiltak[]) => void
  tiltakFilter: string
  risikoscenarioList: IRisikoscenario[]
  formRef: RefObject<any>
}

export const TiltakAccordionList: FunctionComponent<TProps> = ({
  pvkDokument,
  tiltakList,
  setTiltakList,
  filteredTiltakList,
  setFilteredTiltakList,
  tiltakFilter,
  risikoscenarioList,
  formRef,
}) => {
  const now = new Date().toISOString()

  const router = useRouter()
  const queryParams = useSearchParams()
  const steg: string | null = queryParams.get('steg')
  const tiltakId: string | null = queryParams.get('tiltak')
  const filter: string | null = queryParams.get('filter')
  const tabQuery: string | null = queryParams.get('tab')
  const accordionRef = useRef<HTMLButtonElement>(null)
  const [isUnsaved, setIsUnsaved] = useState<boolean>(false)
  const [navigateUrl, setNavigateUrl] = useState<string>('')

  useEffect(() => {
    if (tiltakId) {
      setTimeout(() => {
        const element: HTMLElement | null = document.getElementById(tiltakId)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' })
        }
      }, 200)
    }
  }, [])

  const handleAccordionChange = (tiltakId?: string): void => {
    if (tiltakId) {
      setNavigateUrl(pvkDokumentasjonTabFilterTiltakUrl(steg, tabQuery, filter, tiltakId))
      if (formRef.current?.dirty) {
        setIsUnsaved(true)
      } else {
        router.push(pvkDokumentasjonTabFilterTiltakUrl(steg, tabQuery, filter, tiltakId), {
          scroll: false,
        })
      }
      setTimeout(() => {
        if (accordionRef.current) {
          window.scrollTo({ top: accordionRef.current.offsetTop - 30, behavior: 'smooth' })
        }
      }, 200)
    } else {
      setNavigateUrl(pvkDokumentasjonTabFilterUrl(steg, tabQuery))
      if (formRef.current?.dirty) {
        setIsUnsaved(true)
      } else {
        router.push(pvkDokumentasjonTabFilterUrl(steg, tabQuery), { scroll: false })
      }
    }
  }

  return (
    <div>
      <Accordion className='mt-4'>
        {filteredTiltakList.map((tiltak, index) => {
          const expanded: boolean = tiltakId === tiltak.id

          return (
            <Accordion.Item
              key={`${index}_${tiltak.navn}`}
              id={tiltak.id}
              open={expanded}
              onOpenChange={(open: boolean) => {
                handleAccordionChange(open ? tiltak.id : undefined)
              }}
            >
              <Accordion.Header
                className='sticky top-0 z-1 bg-white'
                ref={expanded ? accordionRef : undefined}
              >
                {tiltak.navn}{' '}
                <div className='flex gap-2'>
                  {!tiltak.ansvarlig.navIdent && !tiltak.ansvarligTeam.name && (
                    <Tag variant='alt2'>Tiltaksansvarlig savnes</Tag>
                  )}
                  {!tiltak.iverksatt && !tiltak.frist && (
                    <Tag variant='alt2'>Tiltaksfrist savnes</Tag>
                  )}
                  {!tiltak.iverksatt &&
                    tiltak.frist &&
                    Math.abs(
                      moment(now).startOf('day').diff(moment(tiltak.frist).startOf('day'), 'day')
                    ) <= 3 &&
                    moment(now).isBefore(moment(tiltak.frist), 'day') && (
                      <Tag variant='warning'>Tiltaksfrist utløper snart</Tag>
                    )}
                  {!tiltak.iverksatt &&
                    tiltak.frist &&
                    moment(now).isAfter(moment(tiltak.frist), 'day') && (
                      <Tag variant='warning'>Tiltaksfrist utløpt</Tag>
                    )}
                </div>
              </Accordion.Header>
              {expanded && (
                <Accordion.Content>
                  <TiltakAccordionContent
                    pvkDokument={pvkDokument}
                    tiltak={tiltak}
                    risikoscenarioList={risikoscenarioList}
                    tiltakList={tiltakList}
                    filteredTiltakList={filteredTiltakList}
                    setTiltakList={setTiltakList}
                    setFilteredTiltakList={setFilteredTiltakList}
                    tiltakFilter={tiltakFilter}
                    formRef={formRef}
                  />
                </Accordion.Content>
              )}
            </Accordion.Item>
          )
        })}
      </Accordion>

      <AccordianAlertModal
        isOpen={isUnsaved}
        setIsOpen={setIsUnsaved}
        navigateUrl={navigateUrl}
        formRef={formRef}
      />
    </div>
  )
}

export const TiltakAccordionContent: FunctionComponent<TContentProps> = ({
  tiltak,
  pvkDokument,
  risikoscenarioList,
  tiltakList,
  setTiltakList,
  setFilteredTiltakList,
  tiltakFilter,
  formRef,
}) => {
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false)
  const [iverksattFormDirty, setIverksattFormDirty] = useState<boolean>(false)

  const submit = async (submitedValues: ITiltak) => {
    await updateTiltak(submitedValues)
      .then((response) => {
        const updatedTiltakList: ITiltak[] = tiltakList.map((tiltak) => {
          if (tiltak.id === response.id) {
            return { ...response }
          } else {
            return tiltak
          }
        })
        setTiltakList(updatedTiltakList)
        setFilteredTiltakList(filterTiltakList(updatedTiltakList, tiltakFilter))
      })
      .finally(() => {
        setIsEditModalOpen(false)
        setIverksattFormDirty(false)
      })
  }

  return (
    <div>
      <TiltakView
        tiltak={tiltak}
        risikoscenarioList={risikoscenarioList}
        etterlevelseDokumentasjonId={pvkDokument.etterlevelseDokumentId}
      />
      {!iverksattFormDirty && pvkDokument.status !== EPvkDokumentStatus.GODKJENT_AV_RISIKOEIER && (
        <div className='mb-5'>
          <Button
            type='button'
            variant='tertiary'
            size='small'
            icon={<PencilIcon title='' aria-hidden />}
            onClick={() => setIsEditModalOpen(true)}
          >
            Rediger tiltak
          </Button>
        </div>
      )}

      <IverksattTiltakForm
        tiltak={tiltak}
        risikoscenarioList={risikoscenarioList}
        submit={submit}
        setIverksattFormDirty={setIverksattFormDirty}
        formRef={formRef}
        etterlevelseDokumentasjonId={pvkDokument.etterlevelseDokumentId}
      />

      {isEditModalOpen && (
        <Modal
          open={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          header={{ heading: 'Rediger tiltak' }}
        >
          <Modal.Body>
            <TiltakForm
              initialValues={mapTiltakToFormValue(tiltak)}
              pvkDokumentId={tiltak.pvkDokumentId}
              submit={submit}
              formRef={formRef}
              close={() => setIsEditModalOpen(false)}
            />
          </Modal.Body>
        </Modal>
      )}
    </div>
  )
}
