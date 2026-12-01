import { FunctionComponent } from 'react'
import { KravInfoView } from '@/components/krav/kravPage/kravInfoView/kravViewInfo'
import { IKravVersjon, TKravQL } from '@/constants/krav/kravConstants'
import { KravKnapper } from './kravKnapper/kravKnapper'

type TProps = {
  krav: TKravQL
  alleKravVersjonerUtenUtkast: IKravVersjon[]
  alleKravVersjoner: IKravVersjon[]
}

export const KravRightSidePanel: FunctionComponent<TProps> = ({
  krav,
  alleKravVersjonerUtenUtkast,
  alleKravVersjoner,
}) => (
  <div className='max-w-lg w-full border-l-2 border-gray-200 pl-3'>
    <KravInfoView
      krav={krav}
      alleKravVersjonerUtenUtkast={alleKravVersjonerUtenUtkast}
      noLastModifiedDate
    />
    <KravKnapper
      alleKravVersjonerUtenUtkast={alleKravVersjonerUtenUtkast}
      krav={krav}
      alleKravVersjoner={alleKravVersjoner}
    />
  </div>
)
