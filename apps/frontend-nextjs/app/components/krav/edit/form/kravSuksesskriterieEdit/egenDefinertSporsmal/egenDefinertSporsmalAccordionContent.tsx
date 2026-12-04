'use client'

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '@navikt/aksel-icons'
import { Box, Button, Link, Table, Tag } from '@navikt/ds-react'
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
  fieldArrayRenderProps: FieldArrayRenderProps
  update: (felter: Partial<ISuksesskriterie>) => void
}

const EgenDefinertSporsmalAccordionContent: FunctionComponent<TProps> = ({
  index,
  suksesskriterium,
  fieldArrayRenderProps,
  update,
}) => {
  const [isLeggTilModalOpen, setIsLeggTilModalOpen] = useState<boolean>(false)
  const [editValue, setEditValue] = useState<IEgenDefinertSporsmal>()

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

          return (
            <Table className='my-5'>
              <Table.Body>
                {egenDefinertSporsmaler.map(
                  (egenDefinertSporsmal: IEgenDefinertSporsmal, sporsmalIndex: number) => {
                    const alleSvarHarIngenKonsekvens =
                      egenDefinertSporsmal.sporsmalType === ESporsmalType.JA_NEI
                        ? egenDefinertSporsmal.konsekvensVedJa ===
                            EKonsekvensType.INGEN_KONSEKVENS &&
                          egenDefinertSporsmal.konsekvensVedNei === EKonsekvensType.INGEN_KONSEKVENS
                        : isFlerValg(egenDefinertSporsmal.sporsmalType)
                          ? egenDefinertSporsmal.svarAlternativer?.every(
                              (svar) => svar.konsekvensAvSvar === EKonsekvensType.INGEN_KONSEKVENS
                            )
                          : false

                    return (
                      <Table.Row key={egenDefinertSporsmal.id}>
                        <Table.HeaderCell scope='row'>
                          <Link
                            as='button'
                            type='button'
                            onClick={() => {
                              setEditValue(egenDefinertSporsmal)
                              setIsLeggTilModalOpen(true)
                            }}
                          >
                            {egenDefinertSporsmal.sporsmal}
                          </Link>
                        </Table.HeaderCell>
                        <Table.DataCell>
                          {sporsmalTypeView(egenDefinertSporsmal.sporsmalType)}
                        </Table.DataCell>
                        <Table.DataCell>
                          {alleSvarHarIngenKonsekvens && indexMedKonsekvens === -1 && (
                            <Tag variant='outline' data-color='danger' size='small'>
                              Ingen konsekvens
                            </Tag>
                          )}
                          {indexMedKonsekvens !== -1 && sporsmalIndex > indexMedKonsekvens && (
                            <Tag variant='outline' data-color='meta-lime' size='small'>
                              Betinget visning
                            </Tag>
                          )}
                        </Table.DataCell>
                        <Table.DataCell>
                          <div className='flex gap-2'>
                            {egenDefinertSporsmaler.length - 1 > sporsmalIndex && (
                              <Button
                                type='button'
                                variant='secondary'
                                icon={
                                  <ArrowDownIcon title={`Flytt svar ${sporsmalIndex + 1} ned`} />
                                }
                                onClick={() => move(sporsmalIndex, sporsmalIndex + 1)}
                              />
                            )}

                            {sporsmalIndex > 0 && (
                              <Button
                                type='button'
                                variant='secondary'
                                icon={<ArrowUpIcon title={`Flytt svar ${sporsmalIndex + 1} opp`} />}
                                onClick={() => move(sporsmalIndex, sporsmalIndex - 1)}
                              />
                            )}

                            <Button
                              type='button'
                              variant='tertiary'
                              size='small'
                              icon={<TrashIcon aria-hidden />}
                              onClick={() => remove(sporsmalIndex)}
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
          update={update}
          editValue={editValue}
        />
      )}
    </Box>
  )
}

export default EgenDefinertSporsmalAccordionContent
