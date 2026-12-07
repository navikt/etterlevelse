'use client'

import { PencilIcon, TrashIcon } from '@navikt/aksel-icons'
import { Button, LocalAlert, ReadMore, Tag } from '@navikt/ds-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { RefObject, useMemo, useState } from 'react'
import { getPvkDokument } from '@/api/pvkDokument/pvkDokumentApi'
import { updateTiltak } from '@/api/tiltak/tiltakApi'
import { IRisikoscenario } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'
import { ITiltak } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/tiltak/tiltakConstants'
import {
  risikoscenarioTiltakUrl,
  risikoscenarioUrl,
} from '@/routes/risikoscenario/risikoscenarioRoutes'
import { isReadOnlyPvkStatus } from '@/util/etterlevelseDokumentasjon/pvkDokument/pvkDokumentUtils'
import AlertPvoUnderArbeidModal from '../pvoTilbakemelding/common/alertPvoUnderArbeidModal'
import { TiltakView } from './common/tiltakView'
import SlettTiltakModal from './edit/slettTiltakModal'
import TiltakForm from './form/tiltakForm'

interface IProps {
  risikoscenario: IRisikoscenario
  setRisikoscenario: (state: IRisikoscenario) => void
  tiltakList: ITiltak[]
  setTiltakList: (state: ITiltak[]) => void
  risikoscenarioList: IRisikoscenario[]
  setRisikoscenarioList: (state: IRisikoscenario[]) => void
  risikoscenarioer: IRisikoscenario[]
  setRisikoscenarioer: (state: IRisikoscenario[]) => void
  setIsEditTiltakFormActive: (state: boolean) => void
  isCreateTiltakFormActive: boolean
  isAddExistingMode: boolean
  etterlevelsesDokumentasjonId: string
  customDelete?: (tiltakId: string) => void
  formRef?: RefObject<any>
  godkjentAvRisikoeierDato?: string
}

export const TiltakReadMoreList = (props: IProps) => {
  const {
    risikoscenario,
    setRisikoscenario: setRirikoscenario,
    tiltakList,
    setTiltakList,
    risikoscenarioList,
    setRisikoscenarioList,
    risikoscenarioer,
    setRisikoscenarioer,
    setIsEditTiltakFormActive,
    isCreateTiltakFormActive,
    isAddExistingMode,
    customDelete,
    formRef,
    godkjentAvRisikoeierDato,
    etterlevelsesDokumentasjonId,
  } = props
  const [activeTiltakForm, setActiveTiltakForm] = useState<boolean>(false)
  const queryParams = useSearchParams()
  const tiltakId = queryParams.get('tiltak')
  const activeTiltak = tiltakId || ''

  return (
    <div>
      {tiltakList
        .filter((tiltak) => risikoscenario.tiltakIds.includes(tiltak.id))
        .map((tiltak, index) => {
          return (
            <div className='mt-3' key={risikoscenario.id + '_' + tiltak.id + '_' + index}>
              <TiltakListContent
                activeTiltak={activeTiltak}
                risikoscenario={risikoscenario}
                setRisikoscenario={setRirikoscenario}
                tiltak={tiltak}
                tiltakList={tiltakList}
                setTiltakList={setTiltakList}
                risikoscenarioList={risikoscenarioList}
                setRisikoscenarioList={setRisikoscenarioList}
                risikoscenarioer={risikoscenarioer}
                setRisikoscenarioer={setRisikoscenarioer}
                setIsEditTiltakFormActive={setIsEditTiltakFormActive}
                isCreateTiltakFormActive={isCreateTiltakFormActive}
                isAddExistingMode={isAddExistingMode}
                customDelete={customDelete}
                formRef={formRef}
                godkjentAvRisikoeierDato={godkjentAvRisikoeierDato}
                activeTiltakForm={activeTiltakForm}
                setActiveTiltakForm={setActiveTiltakForm}
                etterlevelsesDokumentasjonId={etterlevelsesDokumentasjonId}
              />
            </div>
          )
        })}
    </div>
  )
}

interface ITiltakListContentProps extends IProps {
  activeTiltak: string
  tiltak: ITiltak
  activeTiltakForm: boolean
  setActiveTiltakForm: (state: boolean) => void
}

const TiltakListContent = (props: ITiltakListContentProps) => {
  const {
    activeTiltak,
    risikoscenario,
    setRisikoscenario,
    tiltak,
    tiltakList,
    setTiltakList,
    risikoscenarioList,
    setRisikoscenarioList,
    risikoscenarioer,
    setRisikoscenarioer,
    setIsEditTiltakFormActive,
    isCreateTiltakFormActive,
    isAddExistingMode,
    customDelete,
    formRef,
    godkjentAvRisikoeierDato,
    activeTiltakForm,
    setActiveTiltakForm,
    etterlevelsesDokumentasjonId,
  } = props

  const isFromPreviousVersion =
    !!godkjentAvRisikoeierDato &&
    !!tiltak.changeStamp.createdDate &&
    new Date(tiltak.changeStamp.createdDate + 'Z') < new Date(godkjentAvRisikoeierDato)
  const isAnsvarligMissing = !tiltak.ansvarlig?.navIdent && !tiltak.ansvarligTeam?.name
  const isFristMissing = !tiltak.iverksatt && !tiltak.frist
  const [isEditMode, setIsEditMode] = useState<boolean>(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false)
  const [isPvoAlertModalOpen, setIsPvoAlertModalOpen] = useState<boolean>(false)
  const queryParams = useSearchParams()
  const tiltakId = queryParams.get('tiltak')
  const steg = queryParams.get('steg') || undefined
  const router = useRouter()
  const risikoscenarioerConnectedToTiltak = useMemo(() => {
    if (!tiltak || tiltak.id !== activeTiltak) {
      return []
    }

    return tiltak.risikoscenarioIds
      .filter((id) => id !== risikoscenario.id)
      .map((id) => risikoscenarioList.find((risikoscenario) => risikoscenario.id === id)?.navn)
      .filter((navn): navn is string => !!navn)
  }, [tiltak, activeTiltak, risikoscenario.id, risikoscenarioList])

  const submit = async (submitedValues: ITiltak) => {
    await updateTiltak(submitedValues).then((response) => {
      setTiltakList(
        tiltakList.map((tiltak) => {
          if (tiltak.id === response.id) {
            return { ...response }
          } else {
            return tiltak
          }
        })
      )
      setActiveTiltakForm(false)
      setIsEditTiltakFormActive(false)
      setIsEditMode(false)
    })
  }

  const activeFormButton = async (runFunction: () => void) => {
    await getPvkDokument(risikoscenario.pvkDokumentId).then((response) => {
      if (isReadOnlyPvkStatus(response.status)) {
        setIsPvoAlertModalOpen(true)
      } else {
        runFunction()
      }
    })
  }

  return (
    <div key={risikoscenario.id + '_' + tiltak.id}>
      {!isEditMode && (
        <ReadMore
          open={tiltakId === tiltak.id}
          id={risikoscenario.id + '_' + tiltak.id}
          className='mb-3'
          onOpenChange={(open) => {
            if (open) {
              router.push(risikoscenarioTiltakUrl(risikoscenario.id, tiltak.id, steg), {
                scroll: false,
              })
            } else {
              router.push(risikoscenarioUrl(risikoscenario.id, steg), { scroll: false })
            }
          }}
          header={
            <span className='inline-flex flex-wrap items-center gap-2'>
              {tiltak.navn}
              {isAnsvarligMissing && <Tag variant='alt2'>Tiltaksansvarlig savnes</Tag>}
              {isFristMissing && <Tag variant='alt2'>Tiltaksfrist savnes</Tag>}
            </span>
          }
        >
          {(isAnsvarligMissing || isFristMissing) && (
            <LocalAlert className='mb-4' status='warning'>
              <LocalAlert.Header>
                <LocalAlert.Title as='h4'>
                  {isAnsvarligMissing && isFristMissing
                    ? 'Dere har ikke satt tiltaksansvarlig og tiltaksfrist'
                    : isAnsvarligMissing
                      ? 'Dere har ikke satt tiltaksansvarlig'
                      : 'Dere har ikke satt tiltaksfrist'}
                </LocalAlert.Title>
              </LocalAlert.Header>
            </LocalAlert>
          )}
          <TiltakView
            tiltak={tiltak}
            risikoscenarioList={risikoscenarioList}
            etterlevelseDokumentasjonId={etterlevelsesDokumentasjonId}
          />
        </ReadMore>
      )}

      <div>
        {isEditMode && (
          <TiltakForm
            title='Rediger tiltak'
            initialValues={tiltak}
            pvkDokumentId={tiltak.pvkDokumentId}
            submit={submit}
            close={() => {
              setActiveTiltakForm(false)
              setIsEditMode(false)
              setIsEditTiltakFormActive(false)
            }}
            formRef={formRef}
          />
        )}

        {activeTiltak === tiltak.id &&
          !activeTiltakForm &&
          !isEditMode &&
          !isCreateTiltakFormActive &&
          !isAddExistingMode && (
            <div className='flex gap-2 mt-5'>
              <Button
                type='button'
                variant='tertiary'
                size='small'
                icon={<PencilIcon title='' aria-hidden />}
                onClick={async () => {
                  await activeFormButton(() => {
                    setActiveTiltakForm(true)
                    setIsEditTiltakFormActive(true)
                    setIsEditMode(true)
                  })
                }}
              >
                Rediger tiltak
              </Button>

              {!isFromPreviousVersion && (
                <Button
                  type='button'
                  variant='tertiary'
                  size='small'
                  icon={<TrashIcon title='' aria-hidden />}
                  onClick={async () => {
                    await activeFormButton(() => setIsDeleteModalOpen(true))
                  }}
                >
                  Slett tiltak
                </Button>
              )}
            </div>
          )}
      </div>

      {isPvoAlertModalOpen && (
        <AlertPvoUnderArbeidModal
          isOpen={isPvoAlertModalOpen}
          onClose={() => setIsPvoAlertModalOpen(false)}
          pvkDokumentId={risikoscenario.pvkDokumentId}
        />
      )}

      {isDeleteModalOpen && (
        <SlettTiltakModal
          tiltak={tiltak}
          risikoscenario={risikoscenario}
          isDeleteModalOpen={isDeleteModalOpen}
          setIsDeleteModalOpen={setIsDeleteModalOpen}
          risikoscenarioerConnectedToTiltak={risikoscenarioerConnectedToTiltak}
          setRisikoscenario={setRisikoscenario}
          tiltakList={tiltakList}
          setTiltakList={setTiltakList}
          risikoscenarioList={risikoscenarioList}
          setRisikoscenarioList={setRisikoscenarioList}
          risikoscenarioer={risikoscenarioer}
          setRisikoscenarioer={setRisikoscenarioer}
          customDelete={customDelete}
        />
      )}
    </div>
  )
}
