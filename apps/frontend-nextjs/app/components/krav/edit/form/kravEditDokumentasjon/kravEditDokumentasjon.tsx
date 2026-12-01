import { FunctionComponent } from 'react'
import { MultiInputField } from '@/components/common/inputs'

export const KravEditDokumentasjon: FunctionComponent = () => (
  <>
    <MultiInputField
      marginBottom
      linkLabel='Navn på dokument/kilde'
      name='dokumentasjon'
      link
      label='Lenken (url) til kilden'
      linkDescription='For eksempel Navet, Public 360, åpne sider på Sharepoint, eller eksterne sider.'
      buttonText='Legg til kilde'
    />
  </>
)
