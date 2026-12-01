import { UNSAFE_Combobox } from '@navikt/ds-react'
import { FieldArray, FieldArrayRenderProps } from 'formik'

export const KravEditTags = () => {
  const options = [
    { value: 'Personvernkonsekvensvurdering', label: 'Personvernkonsekvensvurdering' },
  ]

  return (
    <FieldArray name='tagger'>
      {(fieldArrayRenderProps: FieldArrayRenderProps) => {
        const selectedIds = (fieldArrayRenderProps.form.values['tagger'] as any[]).map(
          (value: any) => value
        )

        return (
          <div>
            <UNSAFE_Combobox
              label='Tagger'
              description='Tilgjengelig for admin til å sette på tagger'
              options={options}
              isMultiSelect
              selectedOptions={options.filter((option) => selectedIds.includes(option.value))}
              onToggleSelected={(option: string, isSelected: boolean) => {
                if (isSelected) {
                  if (!selectedIds.includes(option)) {
                    fieldArrayRenderProps.push(option)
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
  )
}
