'use client'

import { Form as FormikForm } from 'formik'
import { ComponentProps } from 'react'

export const Form = ({ onKeyDown, ...props }: ComponentProps<typeof FormikForm>) => (
  <FormikForm
    {...props}
    onKeyDown={(event) => {
      onKeyDown?.(event)
      if (
        event.key === 'Enter' &&
        (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)
      ) {
        event.preventDefault()
      }
    }}
  />
)
