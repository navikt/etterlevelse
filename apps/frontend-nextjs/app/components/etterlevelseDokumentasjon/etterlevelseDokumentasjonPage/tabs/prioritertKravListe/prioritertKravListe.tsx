'use client'

import { BodyShort, Button } from '@navikt/ds-react'
import { FieldArray, FieldArrayRenderProps, Formik } from 'formik'
import { FunctionComponent, useContext, useEffect, useState } from 'react'
import {
  etterlevelseDokumentasjonMapToFormVal,
  getEtterlevelseDokumentasjon,
  updateKravPriorityEtterlevelseDokumentasjon,
} from '@/api/etterlevelseDokumentasjon/etterlevelseDokumentasjonApi'
import { Form } from '@/components/common/form/Form'
import EtterlevelseDokumentasjonKravListe from '@/components/etterlevelseDokumentasjon/etterlevelseDokumentasjonPage/tabs/kravListe/etterlevelseDokumentasjonKravListe'
import { PrioriterteKravAccordionList } from '@/components/etterlevelseDokumentasjon/etterlevelseDokumentasjonPage/tabs/prioritertKravListe/prioriterteKravAccordionList'
import { TEtterlevelseDokumentasjonQL } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonConstants'
import { IRisikoscenario } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/risikoscenario/risikoscenarioConstants'
import { ITiltak } from '@/constants/etterlevelseDokumentasjon/personvernkonsekvensevurdering/tiltak/tiltakConstants'
import { TTemaCode } from '@/constants/kodeverk/kodeverkConstants'
import { TKravQL } from '@/constants/krav/kravConstants'
import { IKravPriorityList } from '@/constants/krav/kravPriorityList/kravPriorityListConstants'
import { IVurdering } from '@/constants/pvoTilbakemelding/pvoTilbakemeldingConstants'
import { UserContext } from '@/provider/user/userProvider'

type TProps = {
  loading: boolean
  etterlevelseDokumentasjon: TEtterlevelseDokumentasjonQL
  setEtterlevelseDokumentasjon: (e: TEtterlevelseDokumentasjonQL) => void
  allKravPriority: IKravPriorityList[]
  relevanteStats: TKravQL[]
  temaListe: TTemaCode[]
  risikoscenarioList: IRisikoscenario[]
  allTiltak: ITiltak[]
  isRisikoscenarioLoading: boolean
  previousVurdering?: IVurdering
}

const PrioritertKravListe: FunctionComponent<TProps> = ({
  etterlevelseDokumentasjon,
  setEtterlevelseDokumentasjon,
  relevanteStats,
  temaListe,
  allKravPriority,
  loading,
  risikoscenarioList,
  allTiltak,
  isRisikoscenarioLoading,
  previousVurdering,
}) => {
  const user = useContext(UserContext)
  const [isEditMode, setIsEditMode] = useState<boolean>(false)
  const [updatedEtterlevelseDokumentasjon, setUpdatedEtterlevelseDokumentasjon] =
    useState<TEtterlevelseDokumentasjonQL>()
  const [isLoading, setIsLoading] = useState<boolean>(false)

  const submit = async (value: TEtterlevelseDokumentasjonQL) => {
    await updateKravPriorityEtterlevelseDokumentasjon(value)
      .then((response) => {
        setEtterlevelseDokumentasjon(response)
      })
      .catch((e) => console.debug(e))
  }

  useEffect(() => {
    ;(async () => {
      if (isEditMode) {
        setIsLoading(true)
        await getEtterlevelseDokumentasjon(etterlevelseDokumentasjon.id).then(
          setUpdatedEtterlevelseDokumentasjon
        )
        setIsLoading(false)
      }
    })()
  }, [isEditMode])

  return (
    <div>
      {!isEditMode && (
        <div>
          {etterlevelseDokumentasjon.prioritertKravNummer.length === 0 && (
            <BodyShort>Ingen prioriterte krav i listen</BodyShort>
          )}

          {etterlevelseDokumentasjon.prioritertKravNummer.length !== 0 && (
            <EtterlevelseDokumentasjonKravListe
              temaListe={temaListe}
              relevanteStats={relevanteStats.filter(({ kravNummer }) =>
                etterlevelseDokumentasjon.prioritertKravNummer.includes(kravNummer.toString())
              )}
              utgaattStats={[]}
              allKravPriority={allKravPriority}
              etterlevelseDokumentasjon={etterlevelseDokumentasjon}
              risikoscenarioList={risikoscenarioList}
              allTiltak={allTiltak}
              isRisikoscenarioLoading={isRisikoscenarioLoading}
              loading={loading}
              previousVurdering={previousVurdering}
            />
          )}

          {(etterlevelseDokumentasjon.hasCurrentUserAccess || user.isAdmin()) && (
            <Button
              className='mt-4'
              type='button'
              variant='secondary'
              onClick={() => setIsEditMode(true)}
            >
              Rediger prioriterte krav
            </Button>
          )}
        </div>
      )}
      {isEditMode && !isLoading && updatedEtterlevelseDokumentasjon && (
        <Formik
          validateOnChange={false}
          validateOnBlur={false}
          onSubmit={(values) => {
            submit(values)
            setIsEditMode(false)
          }}
          initialValues={etterlevelseDokumentasjonMapToFormVal(updatedEtterlevelseDokumentasjon)}
        >
          {({ submitForm }) => (
            <Form>
              <div className='mt-4'>
                <FieldArray name='prioritertKravNummer'>
                  {(fieldArrayRenderProps: FieldArrayRenderProps) => (
                    <PrioriterteKravAccordionList
                      fieldArrayRenderProps={fieldArrayRenderProps}
                      allKravPriority={allKravPriority}
                      temaListe={temaListe}
                      kravliste={relevanteStats}
                    />
                  )}
                </FieldArray>
              </div>
              <div className='border-border-subtle flex -mt-1 items-center gap-2 sticky bottom-0 border-black border-t-2 bg-white z-10 py-4'>
                <Button type='button' onClick={submitForm}>
                  Lagre prioriterte krav
                </Button>

                <Button
                  type='button'
                  variant='secondary'
                  onClick={() => {
                    setEtterlevelseDokumentasjon(updatedEtterlevelseDokumentasjon)
                    setIsEditMode(false)
                  }}
                >
                  Avbryt
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      )}
    </div>
  )
}

export default PrioritertKravListe
