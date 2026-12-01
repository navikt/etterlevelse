import { TrashIcon } from '@navikt/aksel-icons'
import { Button, Chips, Table } from '@navikt/ds-react'
import { FieldArrayRenderProps } from 'formik'
import { FunctionComponent } from 'react'
import { ExternalLink } from '../externalLink/externalLink'

type TProps = {
  list: string[]
  onRemove?: (remove: number) => void
  dataColor?: 'accent' | 'neutral' | 'info'
}

export const RenderTagList: FunctionComponent<TProps> = ({
  list,
  onRemove,
  dataColor = 'neutral',
}) => (
  <Chips className='mt-2'>
    {list?.length > 0 &&
      list.map((item: string, index: number) => (
        <div key={`tags_${item}_${index}`}>
          {item &&
            (onRemove ? (
              <Chips.Removable data-color={dataColor} onClick={() => onRemove(index)}>
                {item}
              </Chips.Removable>
            ) : (
              <Chips.Toggle data-color={dataColor} selected>
                {item}
              </Chips.Toggle>
            ))}
        </div>
      ))}
  </Chips>
)

type TRenderTableListProps = {
  fieldArrayRenderProps: FieldArrayRenderProps
  name: string
  fullWidth?: boolean
}

export const RenderTableList: FunctionComponent<TRenderTableListProps> = ({
  fieldArrayRenderProps,
  name,
  fullWidth,
}) => {
  return (
    <Table className={`mt-2.5 ${fullWidth ? 'w-full' : 'w-3/5'}`} size='small'>
      <Table.Body>
        {fieldArrayRenderProps.form.values[name] &&
          fieldArrayRenderProps.form.values[name].map((data: string, index: number) => {
            const urlReg: RegExp = /\[(.+)]\((.+)\)/i
            const urlParts: RegExpMatchArray | null = data.match(urlReg)

            if (urlParts)
              return (
                <Table.Row key={data}>
                  <Table.DataCell>
                    <ExternalLink key={data} href={urlParts[2]}>
                      {urlParts[1]}
                    </ExternalLink>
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
            return (
              <span className='flex' key={data}>
                {data}
              </span>
            )
          })}
      </Table.Body>
    </Table>
  )
}
