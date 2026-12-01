'use client'

import { TrashIcon } from '@navikt/aksel-icons'
import { Button, Label, Table, TextField } from '@navikt/ds-react'
import { FieldArray, FieldArrayRenderProps } from 'formik'
import { ChangeEvent, useContext, useState } from 'react'
import Select, { CSSObjectWithLabel, SingleValue } from 'react-select'
import { FieldWrapper } from '@/components/common/fieldWrapper/fieldWrapper'
import { LabelWithDescription } from '@/components/common/labelWithoTootip.tsx/LabelWithTooltip'
import { Error } from '@/components/common/modalSchema/ModalSchema'
import { FormError } from '@/components/common/modalSchema/formError/formError'
import { LovView } from '@/components/lov/lov'
import { EListName, IRegelverk, TLovCode } from '@/constants/kodeverk/kodeverkConstants'
import { CodelistContext } from '@/provider/kodeverk/kodeverkProvider'
import { borderWidth } from '@/util/style/Style'
import { ettlevColors } from '@/util/theme/theme'

export const RegelverkEdit = () => {
  const [lov, setLov] = useState({ value: '', label: '', description: '' })
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const codelist = useContext(CodelistContext)
  const regelverkObject = (): {
    lov: TLovCode
    spesifisering: string
  } => ({
    lov: codelist.utils.getCode(EListName.LOV, lov.value as string) as TLovCode,
    spesifisering: text,
  })

  const options: {
    value: string
    label: string
    description: string
  }[] = codelist.utils
    .getParsedOptionsForLov()
    .filter((option) => !option.label.includes('(opphevet)'))

  return (
    <FieldWrapper marginBottom id='regelverk'>
      <FieldArray name='regelverk'>
        {(fieldArrayRenderProps: FieldArrayRenderProps) => {
          const add = (): void => {
            if (!text || !lov) return
            if (lov.value === '') {
              setError('Du må velge minst et regelverk')
              return
            }
            setError('')
            fieldArrayRenderProps.push(regelverkObject())
            setLov({ value: '', label: '', description: '' })
            setText('')
          }

          const hasError: boolean = !!fieldArrayRenderProps.form.errors['regelverk'] || error !== ''

          return (
            <div>
              <div>
                <div className='w-full mb-3'>
                  <LabelWithDescription
                    label='Velg relevant regelverk'
                    description='Angi hvilke(n) bestemmelse(r) kravet har sin opprinnelse fra.'
                  />
                  <Select
                    options={options}
                    placeholder='Velg regelverk'
                    aria-label='Velg regelverk'
                    value={lov}
                    onChange={(
                      value: SingleValue<{
                        value: string
                        label: string
                        description: string
                      }>
                    ) => {
                      if (value) {
                        setLov(value)
                      }
                    }}
                    styles={{
                      control: (baseStyles) =>
                        ({
                          ...baseStyles,
                          height: '3rem',
                          borderColor: hasError ? ettlevColors.red500 : ettlevColors.textAreaBorder,
                          ...borderWidth(hasError ? '0.125rem' : '0.063rem'),
                        }) as CSSObjectWithLabel,
                      menu: (baseStyles) =>
                        ({
                          ...baseStyles,
                          zIndex: 2,
                        }) as CSSObjectWithLabel,
                    }}
                  />

                  {error && <Error message={error} />}
                  {!error && <FormError fieldName='regelverk' akselStyling />}
                </div>
                <div className='w-full mb-3'>
                  <LabelWithDescription label='Legg inn paragraf, kapittel eller artikkel fra regelverk du har valgt.' />
                  <TextField
                    label='Paragraf, kapittel eller artikkel i regelverk'
                    hideLabel
                    value={text}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      setText((event.target as HTMLInputElement).value)
                    }
                    placeholder='Beskrivelse, paragraf, artikkel eller kapittel i regelverk'
                  />
                </div>

                <Table className='mt-2.5 w-full mb-3' size='small'>
                  <Table.Body>
                    {fieldArrayRenderProps.form.values.regelverk.map(
                      (regelverk: IRegelverk, index: number) => (
                        <Table.Row key={text}>
                          <Table.DataCell>
                            <LovView regelverk={regelverk} />
                          </Table.DataCell>
                          <Table.DataCell className='flex justify-end'>
                            <Button
                              type='button'
                              variant='tertiary'
                              icon={<TrashIcon aria-hidden aria-label='' />}
                              onClick={() => fieldArrayRenderProps.remove(index)}
                            >
                              Slett lenke
                            </Button>
                          </Table.DataCell>
                        </Table.Row>
                      )
                    )}
                  </Table.Body>
                </Table>

                <div className='min-w-[6.688rem] mb-3'>
                  <Button type='button' onClick={add} variant='secondary'>
                    Legg til regelverk
                  </Button>
                </div>

                {!!lov && text && (
                  <div className='flex items-center mt-2.5'>
                    <Label className='mr-6'>Forhåndsvisning: </Label>
                    <LovView regelverk={regelverkObject()} />
                  </div>
                )}
              </div>
            </div>
          )
        }}
      </FieldArray>
    </FieldWrapper>
  )
}
