'use client'

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '@navikt/aksel-icons'
import { Box, Button, Link, LocalAlert, Table, Tag } from '@navikt/ds-react'
import { FieldArray, FieldArrayRenderProps } from 'formik'
import { FunctionComponent, useState } from 'react'
import {
  EKonsekvensType,
  ESporsmalType,
  IEgenDefinertSporsmal,
  ISuksesskriterie,
} from '@/constants/krav/kravConstants'
import { isFlerValg, sporsmalTypeView } from '@/util/krav/suksesskriterie/egenDefinertUtil'
import ReadMoreForEgenDefinertSporsmal from '../readMoreForEgenDefinertSporsmal'
import EgenDefinertSporsmalModal from './egenDefinertSporsmalModal'

type TProps = {
  suksesskriterium: ISuksesskriterie
  index: number
  scrollMarginTop?: number
  fieldArrayRenderProps: FieldArrayRenderProps
  update: (felter: Partial<ISuksesskriterie>) => void
}

const EgenDefinertSporsmalAccordionContent: FunctionComponent<TProps> = ({
  index,
  scrollMarginTop,
  suksesskriterium,
  fieldArrayRenderProps,
  update,
}) => {
  const [isLeggTilModalOpen, setIsLeggTilModalOpen] = useState<boolean>(false)
  const [editValue, setEditValue] = useState<IEgenDefinertSporsmal>()
  const [moved, setMoved] = useState<boolean>(false)

  return (
    <Box padding='space-16' background='brand-blue-soft' borderRadius='0 0 0 8' className='mt-1'>
      <ReadMoreForEgenDefinertSporsmal />

      <FieldArray name={`suksesskriterier[${index}].egenDefinertSporsmaler`}>
        {({ form, remove, move }) => {
          const egenDefinertSporsmaler = form.values.suksesskriterier[index]
            .egenDefinertSporsmaler as IEgenDefinertSporsmal[]

          const indexMedKonsekvens = egenDefinertSporsmaler.findIndex((egenDefinertSporsmal) => {
            if (egenDefinertSporsmal.sporsmalType === ESporsmalType.JA_NEI) {
              return (
                egenDefinertSporsmal.konsekvensVedJa !== EKonsekvensType.INGEN_KONSEKVENS ||
                egenDefinertSporsmal.konsekvensVedNei !== EKonsekvensType.INGEN_KONSEKVENS
              )
            } else if (isFlerValg(egenDefinertSporsmal.sporsmalType)) {
              return egenDefinertSporsmal.svarAlternativer?.some(
                (svar) => svar.konsekvensAvSvar !== EKonsekvensType.INGEN_KONSEKVENS
              )
            }
          })

          const minstEttSporsmalHarIngenKonsekvensPaAlleSvar = egenDefinertSporsmaler.some(
            (sporsmal) => {
              if (sporsmal.sporsmalType === ESporsmalType.JA_NEI) {
                return (
                  sporsmal.konsekvensVedJa === EKonsekvensType.INGEN_KONSEKVENS &&
                  sporsmal.konsekvensVedNei === EKonsekvensType.INGEN_KONSEKVENS
                )
              } else if (isFlerValg(sporsmal.sporsmalType)) {
                return (
                  sporsmal.svarAlternativer &&
                  sporsmal.svarAlternativer.every(
                    (svar) => svar.konsekvensAvSvar === EKonsekvensType.INGEN_KONSEKVENS
                  )
                )
              }
            }
          )

          const alleSporsmalHarIngenKonsekvens = egenDefinertSporsmaler.every((sporsmal) => {
            if (sporsmal.sporsmalType === ESporsmalType.JA_NEI) {
              return (
                sporsmal.konsekvensVedJa === EKonsekvensType.INGEN_KONSEKVENS &&
                sporsmal.konsekvensVedNei === EKonsekvensType.INGEN_KONSEKVENS
              )
            } else if (isFlerValg(sporsmal.sporsmalType)) {
              return (
                sporsmal.svarAlternativer &&
                sporsmal.svarAlternativer.every(
                  (svar) => svar.konsekvensAvSvar === EKonsekvensType.INGEN_KONSEKVENS
                )
              )
            }
          })

          return (
            <div
              id={`suksesskriterier[${index}].egenDefinertSporsmaler`}
              className='my-5'
              style={{ scrollMarginTop }}
            >
              <Table className='block xl:table'>
                <Table.Body className='block xl:table-row-group'>
                  {egenDefinertSporsmaler.map(
                    (egenDefinertSporsmal: IEgenDefinertSporsmal, sporsmalIndex: number) => {
                      const alleSvarHarIngenKonsekvens =
                        egenDefinertSporsmal.sporsmalType === ESporsmalType.JA_NEI
                          ? egenDefinertSporsmal.konsekvensVedJa ===
                              EKonsekvensType.INGEN_KONSEKVENS &&
                            egenDefinertSporsmal.konsekvensVedNei ===
                              EKonsekvensType.INGEN_KONSEKVENS
                          : isFlerValg(egenDefinertSporsmal.sporsmalType)
                            ? egenDefinertSporsmal.svarAlternativer?.every(
                                (svar) => svar.konsekvensAvSvar === EKonsekvensType.INGEN_KONSEKVENS
                              )
                            : false

                      return (
                        <Table.Row
                          key={egenDefinertSporsmal.id}
                          className='block border-b border-(--ax-border-neutral-subtleA) xl:table-row xl:border-b-0'
                        >
                          <Table.HeaderCell
                            scope='row'
                            className='block border-b-0 xl:table-cell xl:border-b'
                          >
                            <div>
                              <Link
                                as='button'
                                type='button'
                                onClick={() => {
                                  setEditValue(egenDefinertSporsmal)
                                  setIsLeggTilModalOpen(true)
                                }}
                                className='w-full max-w-[40ch] justify-start text-left wrap-anywhere xl:w-[40ch]'
                              >
                                {egenDefinertSporsmal.sporsmal}
                              </Link>
                            </div>
                          </Table.HeaderCell>
                          <Table.DataCell className='block border-b-0 xl:table-cell xl:max-w-[15ch] xl:border-b'>
                            {sporsmalTypeView(egenDefinertSporsmal.sporsmalType)}
                          </Table.DataCell>
                          <Table.DataCell className='block border-b-0 xl:table-cell xl:border-b'>
                            <div className='flex flex-col gap-2'>
                              {indexMedKonsekvens !== -1 && sporsmalIndex > indexMedKonsekvens && (
                                <Tag
                                  variant='outline'
                                  data-color='meta-lime'
                                  size='small'
                                  className='w-fit'
                                >
                                  Betinget visning
                                </Tag>
                              )}
                              {alleSvarHarIngenKonsekvens && (
                                <Tag
                                  variant='outline'
                                  data-color='danger'
                                  size='small'
                                  className='w-fit'
                                >
                                  Ingen konsekvens
                                </Tag>
                              )}
                            </div>
                          </Table.DataCell>
                          <Table.DataCell className='block border-b-0 xl:table-cell xl:border-b'>
                            <div className='flex flex-wrap gap-2'>
                              {egenDefinertSporsmaler.length - 1 > sporsmalIndex && (
                                <Button
                                  type='button'
                                  variant='secondary'
                                  icon={
                                    <ArrowDownIcon title={`Flytt svar ${sporsmalIndex + 1} ned`} />
                                  }
                                  onClick={() => {
                                    update({
                                      egenDefinertSporsmaler:
                                        suksesskriterium.egenDefinertSporsmaler.map((sporsmal) => {
                                          if (sporsmal.sporsmalType === ESporsmalType.JA_NEI) {
                                            return {
                                              ...sporsmal,
                                              konsekvensVedJa: EKonsekvensType.INGEN_KONSEKVENS,
                                              konsekvensVedNei: EKonsekvensType.INGEN_KONSEKVENS,
                                            }
                                          } else {
                                            return {
                                              ...sporsmal,
                                              svarAlternativer: sporsmal.svarAlternativer?.map(
                                                (svar) => {
                                                  return {
                                                    ...svar,
                                                    konsekvensAvSvar:
                                                      EKonsekvensType.INGEN_KONSEKVENS,
                                                  }
                                                }
                                              ),
                                            }
                                          }
                                        }),
                                    })
                                    setMoved(true)
                                    move(sporsmalIndex, sporsmalIndex + 1)
                                  }}
                                />
                              )}

                              {sporsmalIndex > 0 && (
                                <Button
                                  type='button'
                                  variant='secondary'
                                  icon={
                                    <ArrowUpIcon title={`Flytt svar ${sporsmalIndex + 1} opp`} />
                                  }
                                  onClick={() => {
                                    update({
                                      egenDefinertSporsmaler:
                                        suksesskriterium.egenDefinertSporsmaler.map((sporsmal) => {
                                          if (sporsmal.sporsmalType === ESporsmalType.JA_NEI) {
                                            return {
                                              ...sporsmal,
                                              konsekvensVedJa: EKonsekvensType.INGEN_KONSEKVENS,
                                              konsekvensVedNei: EKonsekvensType.INGEN_KONSEKVENS,
                                            }
                                          } else {
                                            return {
                                              ...sporsmal,
                                              svarAlternativer: sporsmal.svarAlternativer?.map(
                                                (svar) => {
                                                  return {
                                                    ...svar,
                                                    konsekvensAvSvar:
                                                      EKonsekvensType.INGEN_KONSEKVENS,
                                                  }
                                                }
                                              ),
                                            }
                                          }
                                        }),
                                    })
                                    setMoved(true)
                                    move(sporsmalIndex, sporsmalIndex - 1)
                                  }}
                                />
                              )}

                              <Button
                                type='button'
                                variant='tertiary'
                                size='small'
                                icon={<TrashIcon aria-hidden />}
                                onClick={() => {
                                  remove(sporsmalIndex)
                                }}
                                className='ml-4'
                              >
                                Slett spørsmål
                              </Button>
                            </div>
                          </Table.DataCell>
                        </Table.Row>
                      )
                    }
                  )}
                </Table.Body>
              </Table>

              {minstEttSporsmalHarIngenKonsekvensPaAlleSvar && !alleSporsmalHarIngenKonsekvens && (
                <LocalAlert status='warning' className='mt-3' role='alert'>
                  <LocalAlert.Header>
                    <LocalAlert.Title>
                      Svar på spørsmål må har betydning for om etterlever oppfyller suksesskriteriet
                    </LocalAlert.Title>
                  </LocalAlert.Header>
                  <LocalAlert.Content>
                    Egendefinerte spørsmål brukes for å bestemme om etterlever faktisk oppfyller
                    suksesskriteriet. Det er lov å tilby noen svar uten betydning for oppfyllelse,
                    for eksempel hvis du skal stille et betinget oppfølgingsspørsmål. Likevel må
                    noen av svarene på et enkelt spørsmål ha betydning for suksesskriteriets
                    oppfyllelse. Du må redigere spørsmålet.
                  </LocalAlert.Content>
                </LocalAlert>
              )}

              {moved && alleSporsmalHarIngenKonsekvens && (
                <LocalAlert status='warning' className='mt-3' role='alert'>
                  <LocalAlert.Header>
                    <LocalAlert.Title>
                      Fordi du har endret spørsmålsrekkefølgen, er konsekvens for alle spørsmål
                      nullstilt
                    </LocalAlert.Title>
                  </LocalAlert.Header>
                  <LocalAlert.Content>
                    Du må redigere alle spørsmål, og velge på nytt hva enkelte svar vil ha å si for
                    hvorvidt suksesskriterier er oppfylt.
                  </LocalAlert.Content>
                </LocalAlert>
              )}
            </div>
          )
        }}
      </FieldArray>

      <Button
        type='button'
        variant='secondary'
        icon={<PlusIcon aria-hidden />}
        className='mt-6'
        onClick={() => {
          setEditValue(undefined)
          setIsLeggTilModalOpen(true)
        }}
      >
        Legg til et spørsmål
      </Button>

      {isLeggTilModalOpen && (
        <EgenDefinertSporsmalModal
          isOpen={isLeggTilModalOpen}
          setIsOpen={setIsLeggTilModalOpen}
          suksesskriterium={suksesskriterium}
          index={index}
          fieldArrayRenderProps={fieldArrayRenderProps}
          update={(felter) => {
            update(felter)
          }}
          setMoved={setMoved}
          editValue={editValue}
        />
      )}
    </Box>
  )
}

export default EgenDefinertSporsmalAccordionContent
