'use client'

import { Button, Spacer } from '@navikt/ds-react'
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useRouter } from 'next/navigation'
import { FunctionComponent, useContext, useMemo } from 'react'
import { EKravStatus, IKravVersjon, TKravQL } from '@/constants/krav/kravConstants'
import { UserContext } from '@/provider/user/userProvider'
import {
  kravNyVersjonIdUrl,
  kravRedigeringIdUrl,
  kravlisteQueryUrl,
} from '@/routes/krav/kravRoutes'
import { hasKravExpired } from '@/util/krav/kravUtil'
import { KravSlettKnapp } from './kravSlettKnapp/kravSlettKnapp'

type TProps = {
  alleKravVersjonerUtenUtkast: IKravVersjon[]
  alleKravVersjoner: IKravVersjon[]
  krav: TKravQL
}

export const KravKnapper: FunctionComponent<TProps> = ({
  alleKravVersjonerUtenUtkast,
  alleKravVersjoner,
  krav,
}) => {
  const nyKravVersjonIUtkast = useMemo(() => {
    const finnesNyVersjonIUtkast = alleKravVersjoner.filter(
      (nyKrav) =>
        Number(nyKrav.kravVersjon) > Number(krav.kravVersjon) &&
        nyKrav.kravStatus === EKravStatus.UTKAST
    )

    if (finnesNyVersjonIUtkast.length > 0) {
      return finnesNyVersjonIUtkast[0]
    } else {
      return undefined
    }
  }, [alleKravVersjoner])

  const router: AppRouterInstance = useRouter()
  const user = useContext(UserContext)

  const slettKravButtonShouldOnlyBeVisibleOnUtkast: boolean = krav.status === EKravStatus.UTKAST

  return (
    <div className='mt-8'>
      {krav.id &&
        ((user.isKraveier() && !hasKravExpired(alleKravVersjonerUtenUtkast, krav)) ||
          user.isAdmin()) && (
          <div>
            <div className='flex flex-1'>
              {(!hasKravExpired(alleKravVersjonerUtenUtkast, krav) || user.isAdmin()) && (
                <Button
                  type='button'
                  size='small'
                  variant='primary'
                  onClick={() => {
                    router.push(kravRedigeringIdUrl(krav.id))
                  }}
                >
                  Rediger krav
                </Button>
              )}

              {krav.status === EKravStatus.AKTIV && (
                <Button
                  type='button'
                  className='ml-4'
                  size='small'
                  onClick={() => {
                    if (nyKravVersjonIUtkast) {
                      router.push(kravRedigeringIdUrl(nyKravVersjonIUtkast.kravId))
                    } else {
                      router.push(kravNyVersjonIdUrl(krav.id))
                    }
                  }}
                  variant='secondary'
                >
                  {nyKravVersjonIUtkast ? 'Rediger ny kravversjon' : 'Ny versjon av krav'}
                </Button>
              )}
              <Spacer />
            </div>
            {(slettKravButtonShouldOnlyBeVisibleOnUtkast || user.isAdmin()) && (
              <div className='mt-2.5 flex'>
                <KravSlettKnapp
                  kravId={krav.id}
                  version={krav.version}
                  buttonLabel='Slett krav'
                  buttonSize='small'
                  redirect={kravlisteQueryUrl()}
                />
              </div>
            )}
          </div>
        )}
    </div>
  )
}
