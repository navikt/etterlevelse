'use client'

import { UNSAFE_Combobox } from '@navikt/ds-react'
import { FieldArray, FieldArrayRenderProps } from 'formik'
import { useContext } from 'react'
import { FieldWrapper } from '@/components/common/fieldWrapper/fieldWrapper'
import { TOr } from '@/constants/commonConstants'
import { EListName, ICode } from '@/constants/kodeverk/kodeverkConstants'
import { CodelistContext } from '@/provider/kodeverk/kodeverkProvider'

interface IKravEditMultiOptionFieldProps {
  label: string
  name: string
  caption?: string
  marginBottom?: boolean
}

type TKravEditMultiOptionFieldTypes = TOr<
  { options: { value: string; label: string; description: string }[] },
  { listName: EListName }
>

export const KravEditMultiOptionField = (
  props: IKravEditMultiOptionFieldProps & TKravEditMultiOptionFieldTypes
) => {
  const { label, name, caption, marginBottom } = props
  const codelist = useContext(CodelistContext)
  const options: {
    value: string
    label: string
    description: string
  }[] = props.options || codelist.utils.getParsedOptions(props.listName)

  return (
    <FieldWrapper marginBottom={marginBottom}>
      <FieldArray name={name}>
        {(fieldArrayRenderProps: FieldArrayRenderProps) => {
          const selectedIds = (fieldArrayRenderProps.form.values[name] as any[]).map(
            (value: any) => (props.listName ? (value as ICode).code : value)
          )
          return (
            <div>
              <UNSAFE_Combobox
                label={label}
                description={caption}
                options={options}
                isMultiSelect
                selectedOptions={options.filter((option) => selectedIds.includes(option.value))}
                onToggleSelected={(option: string, isSelected: boolean) => {
                  if (isSelected) {
                    if (!selectedIds.includes(option)) {
                      fieldArrayRenderProps.push(
                        props.listName ? codelist.utils.getCode(props.listName, option) : option
                      )
                    }
                  } else {
                    const index = selectedIds.indexOf(option)
                    if (index !== -1) {
                      fieldArrayRenderProps.remove(index)
                    }
                  }
                }}
              />
            </div>
          )
        }}
      </FieldArray>
    </FieldWrapper>
  )
}
