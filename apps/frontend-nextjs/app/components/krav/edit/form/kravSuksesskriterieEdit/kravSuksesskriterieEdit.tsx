import { PlusIcon, TrashIcon } from '@navikt/aksel-icons'
import {
  BodyShort,
  Box,
  Button,
  ExpansionCard,
  Heading,
  TextField,
  ToggleGroup,
} from '@navikt/ds-react'
import { FieldArray, FieldArrayRenderProps } from 'formik'
import _ from 'lodash'
import { ChangeEvent, FunctionComponent, useEffect, useRef, useState } from 'react'
import { FieldWrapper } from '@/components/common/fieldWrapper/fieldWrapper'
import { LabelWithDescription } from '@/components/common/labelWithoTootip.tsx/LabelWithTooltip'
import { Markdown } from '@/components/common/markdown/markdown'
import { RearrangeButtons } from '@/components/common/rearrangeButtons/rearrangeButtons'
import TextEditor from '@/components/common/textEditor/TextEditor'
import {
  EKravStatus,
  ESuksesskriteriumFlyt,
  ISuksesskriterie,
} from '@/constants/krav/kravConstants'
import { env } from '@/util/env/env'
import { useDebouncedState } from '@/util/hooks/customHooks/customHooks'
import { feilmelding, flytFelter } from '@/util/krav/suksesskriterie/suksesskriterieUtil'
import KravSuksesskriterieAccordionField from './kravSuksesskriterieAccordionField'

type TKravSuksesskriterieEditProps = {
  newVersion?: boolean
  newKrav?: boolean
}

export const KravSuksesskriterierEdit: FunctionComponent<TKravSuksesskriterieEditProps> = ({
  newVersion,
  newKrav,
}) => (
  <FieldWrapper>
    <FieldArray name='suksesskriterier'>
      {(fieldArrayRenderProps: FieldArrayRenderProps) => (
        <KriterieList
          fieldArrayRenderProps={fieldArrayRenderProps}
          newVersion={newVersion}
          newKrav={newKrav}
        />
      )}
    </FieldArray>
  </FieldWrapper>
)

const nextId = (suksesskriterier: ISuksesskriterie[]): number => {
  const max = _.max(suksesskriterier.map((suksesskriterium) => suksesskriterium.id)) || 0
  return max + 1
}

interface IPropsKriterieList {
  fieldArrayRenderProps: FieldArrayRenderProps
  newVersion?: boolean
  newKrav?: boolean
}

type TAddSuksessKriterieButtonProps = {
  fieldArrayRenderProps: FieldArrayRenderProps
  suksesskriterier: ISuksesskriterie[]
}

const AddSuksessKriterieButton: FunctionComponent<TAddSuksessKriterieButtonProps> = ({
  suksesskriterier,
  fieldArrayRenderProps,
}) => (
  <div className='my-4'>
    <Button
      type='button'
      icon={<PlusIcon aria-label='' aria-hidden />}
      variant='secondary'
      disabled={suksesskriterier.length >= 15}
      onClick={() =>
        //TODO KRAV fjern isDev check når den er klar til å prod settes,
        // verdi skal være UNDEFINED
        fieldArrayRenderProps.push({
          id: nextId(suksesskriterier),
          navn: '',
          beskrivelse: '',
          behovForBegrunnelse: 'true',
          deaktiverteSuksesskriterieStatus: [],
          oppfyltStatusFlyt: env.isDev
            ? ESuksesskriteriumFlyt.UNDEFINED
            : ESuksesskriteriumFlyt.INGEN_KONSEKVENS,
          hopperOverTilSuksesskriterieIndexForOppfyltFlyt: undefined,
          ikkeOppfyltStatusFlyt: env.isDev
            ? ESuksesskriteriumFlyt.UNDEFINED
            : ESuksesskriteriumFlyt.INGEN_KONSEKVENS,
          hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt: undefined,
          ikkeRelevantStatusFlyt: env.isDev
            ? ESuksesskriteriumFlyt.UNDEFINED
            : ESuksesskriteriumFlyt.INGEN_KONSEKVENS,
          hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt: undefined,
        })
      }
    >
      Legg til suksesskriterium
    </Button>
  </div>
)

const nullstillFlyt = (
  suksesskriterium: ISuksesskriterie
): { suksesskriterium: ISuksesskriterie; nullstilt: boolean } => {
  const { GA_OVER_NOEN_SUKSESSKRITERIER, GA_OVER_RESTERENDE_SUKSESSKRITERIER, UNDEFINED } =
    ESuksesskriteriumFlyt
  const skalNullstilles = (flyt: ESuksesskriteriumFlyt) =>
    flyt === GA_OVER_NOEN_SUKSESSKRITERIER || flyt === GA_OVER_RESTERENDE_SUKSESSKRITERIER
  const oppfylt = skalNullstilles(suksesskriterium.oppfyltStatusFlyt)
  const ikkeOppfylt = skalNullstilles(suksesskriterium.ikkeOppfyltStatusFlyt)
  const ikkeRelevant = skalNullstilles(suksesskriterium.ikkeRelevantStatusFlyt)

  return {
    nullstilt: oppfylt || ikkeOppfylt || ikkeRelevant,
    suksesskriterium: {
      ...suksesskriterium,
      ...(oppfylt && {
        oppfyltStatusFlyt: UNDEFINED,
        hopperOverTilSuksesskriterieIndexForOppfyltFlyt: undefined,
      }),
      ...(ikkeOppfylt && {
        ikkeOppfyltStatusFlyt: UNDEFINED,
        hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt: undefined,
      }),
      ...(ikkeRelevant && {
        ikkeRelevantStatusFlyt: UNDEFINED,
        hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt: undefined,
      }),
    },
  }
}

const KriterieList = ({ fieldArrayRenderProps, newVersion, newKrav }: IPropsKriterieList) => {
  const suksesskriterier = fieldArrayRenderProps.form.values.suksesskriterier as ISuksesskriterie[]
  const [nullstiltFlytIds, setNullstiltFlytIds] = useState<number[]>([])

  const updateIndex = (index: number, newIndex: number) => {
    const sukesskriterieListToUpdate = [...suksesskriterier]
    const [suksesskriterieToMove] = sukesskriterieListToUpdate.splice(index, 1)
    sukesskriterieListToUpdate.splice(newIndex, 0, suksesskriterieToMove)

    const resultat = sukesskriterieListToUpdate.map(nullstillFlyt)
    const nyeNullstilteIds = resultat
      .filter(({ nullstilt }) => nullstilt)
      .map(({ suksesskriterium }) => suksesskriterium.id)

    fieldArrayRenderProps.form.setFieldValue(
      'suksesskriterier',
      resultat.map(({ suksesskriterium }) => suksesskriterium)
    )
    setNullstiltFlytIds((ids) => _.union(ids, nyeNullstilteIds))
  }

  return (
    <div className='flex flex-col gap-2'>
      {suksesskriterier.map((suksesskriterium, index) => (
        <Kriterie
          key={suksesskriterium.id}
          suksesskriterium={suksesskriterium}
          index={index}
          arrayLength={suksesskriterier.length}
          update={(felter) => {
            const entries = Object.entries(felter)
            entries.forEach(([felt, verdi], i) =>
              fieldArrayRenderProps.form.setFieldValue(
                `suksesskriterier[${index}].${felt}`,
                verdi,
                i === entries.length - 1
              )
            )
          }}
          remove={() => {
            fieldArrayRenderProps.remove(index)
          }}
          fieldArrayRenderProps={fieldArrayRenderProps}
          newVersion={newVersion}
          updateIndex={(newIndex) => updateIndex(index, newIndex)}
          visFlytNullstiltVarsel={nullstiltFlytIds.includes(suksesskriterium.id)}
        />
      ))}

      {newKrav && (
        <AddSuksessKriterieButton
          suksesskriterier={suksesskriterier}
          fieldArrayRenderProps={fieldArrayRenderProps}
        />
      )}

      {!newKrav &&
        (fieldArrayRenderProps.form.initialValues.status !== EKravStatus.AKTIV || newVersion) && (
          <AddSuksessKriterieButton
            suksesskriterier={suksesskriterier}
            fieldArrayRenderProps={fieldArrayRenderProps}
          />
        )}
    </div>
  )
}

interface IPropsKriterie {
  suksesskriterium: ISuksesskriterie
  index: number
  arrayLength: number
  remove: () => void
  update: (felter: Partial<ISuksesskriterie>) => void
  fieldArrayRenderProps: FieldArrayRenderProps
  newVersion?: boolean
  updateIndex: (newIndex: number) => void
  visFlytNullstiltVarsel: boolean
}

const Kriterie = ({
  suksesskriterium,
  index,
  arrayLength,
  update,
  remove,
  fieldArrayRenderProps,
  newVersion,
  updateIndex,
  visFlytNullstiltVarsel,
}: IPropsKriterie) => {
  const debounceDelay = 500
  const [navn, setNavn] = useState(suksesskriterium.navn)
  const [beskrivelse, setBeskrivelse] = useDebouncedState(
    suksesskriterium.beskrivelse || '',
    debounceDelay
  )
  const [mode, setMode] = useState('edit')
  const headerRef = useRef<HTMLDivElement>(null)
  const [headerHeight, setHeaderHeight] = useState<number>(0)

  const nummer = index + 1

  const flytVelgesPaNyttAlert =
    visFlytNullstiltVarsel &&
    [
      suksesskriterium.oppfyltStatusFlyt,
      suksesskriterium.ikkeOppfyltStatusFlyt,
      suksesskriterium.ikkeRelevantStatusFlyt,
    ].some((flyt) => !flyt || flyt === ESuksesskriteriumFlyt.UNDEFINED)

  const navnFeil = feilmelding(fieldArrayRenderProps, index, 'navn')
  const harFlytFeil = flytFelter.some((felt) => !!feilmelding(fieldArrayRenderProps, index, felt))

  const skalApneFlyt = flytVelgesPaNyttAlert || harFlytFeil
  const skalApneKort = skalApneFlyt || !!navnFeil
  const [kortOpen, setKortOpen] = useState<boolean>(skalApneKort)
  const [forrigeSkalApneKort, setForrigeSkalApneKort] = useState<boolean>(skalApneKort)

  if (skalApneKort !== forrigeSkalApneKort) {
    setForrigeSkalApneKort(skalApneKort)
    if (skalApneKort) setKortOpen(true)
  }

  useEffect(() => {
    update({ navn, beskrivelse })
  }, [navn, beskrivelse])

  useEffect(() => {
    const header = headerRef.current
    if (!header) return
    const observer = new ResizeObserver(() => setHeaderHeight(header.offsetHeight))
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  return (
    <ExpansionCard aria-label={navn} open={kortOpen} onToggle={setKortOpen}>
      <ExpansionCard.Header ref={headerRef} className='sticky top-0 z-10 bg-white'>
        <ExpansionCard.Title size='small' className='wrap-anywhere'>
          {navn}
          <BodyShort size='medium'>{`Suksesskriterium ${nummer} av ${arrayLength}`}</BodyShort>
        </ExpansionCard.Title>
      </ExpansionCard.Header>
      <ExpansionCard.Content className='data-[open=true]:overflow-visible'>
        <Box
          padding='space-16'
          background='brand-blue-soft'
          borderRadius='0 0 0 8'
          className='mt-5 mb-2.5'
        >
          <div className='relative'>
            <Heading level='4' size='small' className='mb-10'>
              Beskriv suksesskriteriet
            </Heading>

            <div className='flex items-center absolute right-0 top-0'>
              <RearrangeButtons
                label='suksesskriterium'
                index={index}
                arrayLength={arrayLength}
                updateIndex={updateIndex}
                marginLeft
              />
            </div>
          </div>

          <div
            id={`suksesskriterier[${index}].navn`}
            className='mb-6.5'
            style={{ scrollMarginTop: headerHeight }}
          >
            <TextField
              label={`Navngi suksesskriterium ${nummer}`}
              value={navn}
              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                setNavn((event.target as HTMLInputElement).value)
              }
              error={navnFeil}
            />
          </div>

          <div>
            <div>
              <LabelWithDescription
                label='Utfyllende om kriteriet'
                description='Som etterlever skal det være mulig å forstå fra suksesskriteriumsbeskrivelsen om man har oppnådd eller ikke oppnådd kriteriet, eller eventuelt om kriteriet ikke er relevant.'
                noMarginBottom
              />
            </div>

            {mode === 'edit' && (
              <TextEditor initialValue={beskrivelse} setValue={setBeskrivelse} height='15.625rem' />
            )}

            {mode === 'view' && (
              <div className='p-8 border-border-subtle-hover border border-solid rounded-md bg-white'>
                <Markdown source={beskrivelse} />
              </div>
            )}
          </div>
          <div className='flex justify-end -mt-px'>
            <ToggleGroup defaultValue='edit' onChange={setMode} size='small'>
              <ToggleGroup.Item value='edit'>Redigering</ToggleGroup.Item>
              <ToggleGroup.Item value='view'>Forhåndsvisning</ToggleGroup.Item>
            </ToggleGroup>
          </div>
        </Box>

        <KravSuksesskriterieAccordionField
          suksesskriterium={suksesskriterium}
          index={index}
          headerHeight={headerHeight}
          fieldArrayRenderProps={fieldArrayRenderProps}
          update={update}
          flytVelgesPaNyttAlert={flytVelgesPaNyttAlert}
          skalApneFlyt={skalApneFlyt}
        />

        {(fieldArrayRenderProps.form.initialValues.status !== EKravStatus.AKTIV || newVersion) && (
          <Button
            variant='secondary'
            type={'button'}
            icon={<TrashIcon title='Fjern suksesskriterium' aria-hidden />}
            onClick={remove}
          >
            Fjern suksesskriterium
          </Button>
        )}
      </ExpansionCard.Content>
    </ExpansionCard>
  )
}
