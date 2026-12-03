'use client'

import { PlusCircleIcon } from '@navikt/aksel-icons'
import { Box, Button } from '@navikt/ds-react'
import { FieldArrayRenderProps } from 'formik'
import { FunctionComponent, useState } from 'react'
import { ISuksesskriterie } from '@/constants/krav/kravConstants'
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

  return (
    <Box padding='space-16' background='brand-blue-soft' borderRadius='0 0 0 8' className='mt-1'>
      <ReadMoreForEgenDefinertSporsmal />

      <Button
        type='button'
        variant='secondary'
        icon={<PlusCircleIcon aria-hidden />}
        className='mt-6'
        onClick={() => setIsLeggTilModalOpen(true)}
      >
        Legg til et spørsmål
      </Button>

      <EgenDefinertSporsmalModal
        isOpen={isLeggTilModalOpen}
        setIsOpen={setIsLeggTilModalOpen}
        suksesskriterium={suksesskriterium}
        index={index}
        fieldArrayRenderProps={fieldArrayRenderProps}
        update={update}
      />
    </Box>
  )
}

export default EgenDefinertSporsmalAccordionContent
