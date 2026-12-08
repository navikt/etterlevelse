import { PadlockLockedFillIcon } from '@navikt/aksel-icons'
import {
  Accordion,
  BodyLong,
  Box,
  Checkbox,
  CheckboxGroup,
  Heading,
  InlineMessage,
  LocalAlert,
  Radio,
  RadioGroup,
  ReadMore,
} from '@navikt/ds-react'
import { AccordionHeader, AccordionItem } from '@navikt/ds-react/Accordion'
import { FieldArrayRenderProps } from 'formik'
import { useEffect, useRef, useState } from 'react'
import {
  ESuksesskriterieStatus,
  suksesskriterieStatusOptions as statusOptions,
} from '@/constants/etterlevelseDokumentasjon/etterlevelse/etterlevelseConstants'
import {
  ESporsmalType,
  ESuksesskriteriumFlyt,
  ISuksesskriterie,
} from '@/constants/krav/kravConstants'
import { env } from '@/util/env/env'
import { feilmelding } from '@/util/krav/suksesskriterie/suksesskriterieUtil'
import EgenDefinertSporsmalAccordionContent from './egenDefinertSporsmal/egenDefinertSporsmalAccordionContent'
import KravSuksesskriterieFlytRadioField from './kravSuksesskriterieFlytRadioField'

const suksesskriterieStatusOptions = statusOptions.map((option) => ({
  ...option,
  obligatorisk: option.value !== ESuksesskriterieStatus.IKKE_RELEVANT,
}))

type TProps = {
  suksesskriterium: ISuksesskriterie
  index: number
  headerHeight: number
  fieldArrayRenderProps: FieldArrayRenderProps
  update: (felter: Partial<ISuksesskriterie>) => void
  flytVelgesPaNyttAlert: boolean
  skalApneFlyt: boolean
}

const KravSuksesskriterieAccordionField = ({
  suksesskriterium,
  index,
  headerHeight,
  fieldArrayRenderProps,
  update,
  flytVelgesPaNyttAlert,
  skalApneFlyt,
}: TProps) => {
  const [behovForBegrunnelse, setBehovForBegrunnelse] = useState<string>(
    suksesskriterium.behovForBegrunnelse === undefined
      ? 'true'
      : suksesskriterium.behovForBegrunnelse.toString()
  )

  const [deaktiverteSuksesskriterieStatus, setDeaktiverteSuksesskriterieStatus] = useState<
    ESuksesskriterieStatus[]
  >(suksesskriterium.deaktiverteSuksesskriterieStatus || [])

  const [oppfyltStatusFlyt, setOppflytStatusFlyt] = useState<ESuksesskriteriumFlyt>(
    suksesskriterium.oppfyltStatusFlyt || ESuksesskriteriumFlyt.UNDEFINED
  )
  const [
    hopperOverTilSuksesskriterieIndexForOppfyltFlyt,
    setHopperOverTilSuksesskriterieIndexForOppfyltFlyt,
  ] = useState<number | undefined>(suksesskriterium.hopperOverTilSuksesskriterieIndexForOppfyltFlyt)
  const [ikkeOppfyltStatusFlyt, setIkkeOppflytStatusFlyt] = useState<ESuksesskriteriumFlyt>(
    suksesskriterium.ikkeOppfyltStatusFlyt || ESuksesskriteriumFlyt.UNDEFINED
  )
  const [
    hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt,
    setHopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt,
  ] = useState<number | undefined>(
    suksesskriterium.hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt
  )
  const [ikkeRelevantStatusFlyt, setIkkeRelevantStatusFlyt] = useState<ESuksesskriteriumFlyt>(
    suksesskriterium.ikkeRelevantStatusFlyt || ESuksesskriteriumFlyt.UNDEFINED
  )
  const [
    hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt,
    setHopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt,
  ] = useState<number | undefined>(
    suksesskriterium.hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt
  )

  const flytAccordionHeaderRef = useRef<HTMLButtonElement>(null)
  const [flytAccordionHeaderHeight, setFlytAccordionHeaderHeight] = useState<number>(0)
  const egenDefinertSporsmalAccordionHeaderRef = useRef<HTMLButtonElement>(null)
  const [egenDefinertSporsmalAccordionHeaderHeight, setEgenDefinertSporsmalAccordionHeaderHeight] =
    useState<number>(0)

  const flytFraSkjema = [
    suksesskriterium.oppfyltStatusFlyt,
    suksesskriterium.hopperOverTilSuksesskriterieIndexForOppfyltFlyt,
    suksesskriterium.ikkeOppfyltStatusFlyt,
    suksesskriterium.hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt,
    suksesskriterium.ikkeRelevantStatusFlyt,
    suksesskriterium.hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt,
  ].join('|')

  const [forrigeFlytFraSkjema, setForrigeFlytFraSkjema] = useState<string>(flytFraSkjema)

  if (flytFraSkjema !== forrigeFlytFraSkjema) {
    setForrigeFlytFraSkjema(flytFraSkjema)
    setOppflytStatusFlyt(suksesskriterium.oppfyltStatusFlyt || ESuksesskriteriumFlyt.UNDEFINED)
    setHopperOverTilSuksesskriterieIndexForOppfyltFlyt(
      suksesskriterium.hopperOverTilSuksesskriterieIndexForOppfyltFlyt
    )
    setIkkeOppflytStatusFlyt(
      suksesskriterium.ikkeOppfyltStatusFlyt || ESuksesskriteriumFlyt.UNDEFINED
    )
    setHopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt(
      suksesskriterium.hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt
    )
    setIkkeRelevantStatusFlyt(
      suksesskriterium.ikkeRelevantStatusFlyt || ESuksesskriteriumFlyt.UNDEFINED
    )
    setHopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt(
      suksesskriterium.hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt
    )
  }

  const [flytAccordionOpen, setFlytAccordionOpen] = useState<boolean>(skalApneFlyt)
  const [forrigeSkalApneFlyt, setForrigeSkalApneFlyt] = useState<boolean>(skalApneFlyt)

  if (skalApneFlyt !== forrigeSkalApneFlyt) {
    setForrigeSkalApneFlyt(skalApneFlyt)
    if (skalApneFlyt) setFlytAccordionOpen(true)
  }

  const oppfyltStatusFlytFeil = feilmelding(fieldArrayRenderProps, index, 'oppfyltStatusFlyt')
  const ikkeOppfyltStatusFlytFeil = feilmelding(
    fieldArrayRenderProps,
    index,
    'ikkeOppfyltStatusFlyt'
  )
  const ikkeRelevantStatusFlytFeil = feilmelding(
    fieldArrayRenderProps,
    index,
    'ikkeRelevantStatusFlyt'
  )
  const hopperOverTilOppfyltFeil = feilmelding(
    fieldArrayRenderProps,
    index,
    'hopperOverTilSuksesskriterieIndexForOppfyltFlyt'
  )
  const hopperOverTilIkkeOppfyltFeil = feilmelding(
    fieldArrayRenderProps,
    index,
    'hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt'
  )
  const hopperOverTilIkkeRelevantFeil = feilmelding(
    fieldArrayRenderProps,
    index,
    'hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt'
  )

  useEffect(() => {
    update({
      behovForBegrunnelse: behovForBegrunnelse === 'true' ? true : false,
      deaktiverteSuksesskriterieStatus,
      oppfyltStatusFlyt,
      hopperOverTilSuksesskriterieIndexForOppfyltFlyt,
      ikkeOppfyltStatusFlyt,
      hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt,
      ikkeRelevantStatusFlyt,
      hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt,
    })
  }, [
    behovForBegrunnelse,
    deaktiverteSuksesskriterieStatus,
    oppfyltStatusFlyt,
    hopperOverTilSuksesskriterieIndexForOppfyltFlyt,
    ikkeOppfyltStatusFlyt,
    hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt,
    ikkeRelevantStatusFlyt,
    hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt,
  ])

  const minstEttEgenDefinertSpormalKreverBegrunnelse =
    fieldArrayRenderProps.form.values.suksesskriterier.some((kriterie: ISuksesskriterie) => {
      return kriterie.egenDefinertSporsmaler.some((sporsmal) => {
        if (sporsmal.sporsmalType === ESporsmalType.JA_NEI) {
          return sporsmal.kreverBegrunnelseVedJa || sporsmal.kreverBegrunnelseVedNei
        } else {
          return (
            sporsmal.svarAlternativer &&
            sporsmal.svarAlternativer.some((svar) => svar.kreverBegrunnelse)
          )
        }
      })
    })

  useEffect(() => {
    const flytAccordionHeader = flytAccordionHeaderRef.current
    if (!flytAccordionHeader) return
    const observer = new ResizeObserver(() =>
      setFlytAccordionHeaderHeight(flytAccordionHeader.offsetHeight)
    )
    observer.observe(flytAccordionHeader)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const egenDefinertSporsmalAccordionHeader = egenDefinertSporsmalAccordionHeaderRef.current
    if (!egenDefinertSporsmalAccordionHeader) return
    const observer = new ResizeObserver(() =>
      setEgenDefinertSporsmalAccordionHeaderHeight(egenDefinertSporsmalAccordionHeader.offsetHeight)
    )
    observer.observe(egenDefinertSporsmalAccordionHeader)
    return () => observer.disconnect()
  }, [])

  return (
    <Accordion className='mb-2.5'>
      {env.isDev && (
        <AccordionItem className='mb-2'>
          <AccordionHeader className='sticky z-9 bg-white' style={{ top: headerHeight }}>
            <Heading level='4' size='small'>
              Obligatorisk: velg om suksesskriteriet også skal ha status “ikke relevant”.
            </Heading>
          </AccordionHeader>
          <Accordion.Content>
            <Box
              padding='space-16'
              background='brand-blue-soft'
              borderRadius='0 0 0 8'
              className='mt-1'
            >
              <CheckboxGroup
                legend='Velg om suksesskriteriet også skal ha status "Ikke relevant".'
                description='Alle suksesskriterier må ha statusene Ikke påbegynt, Under arbeid, Oppfylt og Ikke oppfylt.'
                value={suksesskriterieStatusOptions
                  .map((option) => option.value)
                  .filter((status) => !deaktiverteSuksesskriterieStatus.includes(status))}
                onChange={(aktiveStatuser: ESuksesskriterieStatus[]) => {
                  setDeaktiverteSuksesskriterieStatus(
                    suksesskriterieStatusOptions
                      .filter(
                        (option) => !option.obligatorisk && !aktiveStatuser.includes(option.value)
                      )
                      .map((option) => option.value)
                  )
                }}
              >
                <ReadMore
                  header='Når du vurderer om et suksesskriterium burde ha status “Ikke relevant”.'
                  className='mb-4 mt-3'
                >
                  I seksjonen Styr flyt kan du bestemme om du vil rute etterleveren forbi
                  suksesskriterier eller krav som ikke vil være relevant basert på svar de har
                  oppgitt, slik at de slipper unødig kravdokumentasjon. Dersom du tilrettelegger
                  slik, kan det hende at du ikke har behov for “Ikke relevant” på enkelte
                  suksesskriterier.
                </ReadMore>

                {suksesskriterieStatusOptions.map((option) => (
                  <Checkbox
                    key={option.value}
                    value={option.value}
                    readOnly={option.obligatorisk}
                    className='flex items-center'
                  >
                    <BodyLong className='flex justify-center items-center'>
                      {option.obligatorisk && <PadlockLockedFillIcon aria-hidden />} {option.label}
                    </BodyLong>
                  </Checkbox>
                ))}
              </CheckboxGroup>
            </Box>
          </Accordion.Content>
        </AccordionItem>
      )}

      {env.isDev && (
        <AccordionItem className='mb-2'>
          <AccordionHeader
            ref={egenDefinertSporsmalAccordionHeaderRef}
            className='sticky z-9 bg-white'
            style={{ top: headerHeight }}
          >
            <Heading level='4' size='small'>
              Valgfritt: legge inn egendefinert spørsmål
            </Heading>
          </AccordionHeader>
          <Accordion.Content>
            <EgenDefinertSporsmalAccordionContent
              suksesskriterium={suksesskriterium}
              index={index}
              scrollMarginTop={headerHeight + egenDefinertSporsmalAccordionHeaderHeight}
              fieldArrayRenderProps={fieldArrayRenderProps}
              update={update}
            />
          </Accordion.Content>
        </AccordionItem>
      )}
      <AccordionItem className='mb-2'>
        <AccordionHeader className='sticky z-9 bg-white' style={{ top: headerHeight }}>
          <Heading level='4' size='small'>
            Obligatorisk: velg hvordan etterlever skal kunne besvare suksesskriteriet
          </Heading>
        </AccordionHeader>
        <Accordion.Content>
          <Box
            padding='space-16'
            background='brand-blue-soft'
            borderRadius='0 0 0 8'
            className='mt-1'
          >
            {minstEttEgenDefinertSpormalKreverBegrunnelse && (
              <InlineMessage status='warning' className='mb-5.5'>
                Dette valget er låst fordi du har valgt at enkelte svar på spørsmål styrer hvilken
                type besvarelse som trenges.
              </InlineMessage>
            )}

            <RadioGroup
              legend='Velg type besvarelse:'
              value={minstEttEgenDefinertSpormalKreverBegrunnelse ? '' : behovForBegrunnelse}
              onChange={(value) => {
                fieldArrayRenderProps.form.setFieldValue(
                  'behovForBegrunnelse',
                  value === 'true' ? true : false
                )
                setBehovForBegrunnelse(value)
              }}
              readOnly={minstEttEgenDefinertSpormalKreverBegrunnelse}
            >
              <Radio value='true'>Bekreftelse med tekstlig begrunnelse</Radio>
              <Radio value='false'>Kun bekreftelse </Radio>
              {minstEttEgenDefinertSpormalKreverBegrunnelse && (
                <Radio value=''>
                  Behov for tekstlig begrunnelse styres av egendefinert(e) spørsmål
                </Radio>
              )}
            </RadioGroup>
          </Box>
        </Accordion.Content>
      </AccordionItem>
      {env.isDev && (
        <AccordionItem open={flytAccordionOpen} onOpenChange={setFlytAccordionOpen}>
          <AccordionHeader
            ref={flytAccordionHeaderRef}
            className='sticky z-9 bg-white'
            style={{ top: headerHeight }}
          >
            <Heading level='4' size='small'>
              Obligatorisk: styr flyt etter hvorvidt suksesskriteriet vurderes som oppfylt
            </Heading>
          </AccordionHeader>
          <Accordion.Content>
            <InlineMessage status='info' className='mb-3'>
              Det anbefales at styring av flyt tas sist, etter at alle suksesskriterier er opprettet
              og beskrevet.
            </InlineMessage>

            {flytVelgesPaNyttAlert && (
              <LocalAlert status='warning' className='mb-3'>
                <LocalAlert.Header>
                  <LocalAlert.Title>
                    Fordi du har endret rekkefølgen til noen suksesskriterier, må du velge
                    konsekvens for flyt på nytt.
                  </LocalAlert.Title>
                </LocalAlert.Header>
              </LocalAlert>
            )}

            <KravSuksesskriterieFlytRadioField
              fieldName='oppfyltStatusFlyt'
              hopperOverTilFieldName='hopperOverTilSuksesskriterieIndexForOppfyltFlyt'
              hopperOverTilError={hopperOverTilOppfyltFeil}
              error={oppfyltStatusFlytFeil}
              suksesskriterieStatus='Oppfylt'
              value={oppfyltStatusFlyt}
              setValue={setOppflytStatusFlyt}
              hopperOverTilIndex={hopperOverTilSuksesskriterieIndexForOppfyltFlyt}
              setHopperOverTilIndex={setHopperOverTilSuksesskriterieIndexForOppfyltFlyt}
              index={index}
              suksesskriterier={fieldArrayRenderProps.form.values.suksesskriterier}
              fieldArrayRenderProps={fieldArrayRenderProps}
              scrollMarginTop={headerHeight + flytAccordionHeaderHeight}
              marginTop
              marginBottom
            />

            <KravSuksesskriterieFlytRadioField
              fieldName='ikkeOppfyltStatusFlyt'
              hopperOverTilFieldName='hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt'
              hopperOverTilError={hopperOverTilIkkeOppfyltFeil}
              error={ikkeOppfyltStatusFlytFeil}
              suksesskriterieStatus='Ikke oppfylt'
              value={ikkeOppfyltStatusFlyt}
              setValue={setIkkeOppflytStatusFlyt}
              hopperOverTilIndex={hopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt}
              setHopperOverTilIndex={setHopperOverTilSuksesskriterieIndexForIkkeOppfyltFlyt}
              index={index}
              suksesskriterier={fieldArrayRenderProps.form.values.suksesskriterier}
              fieldArrayRenderProps={fieldArrayRenderProps}
              scrollMarginTop={headerHeight + flytAccordionHeaderHeight}
              marginTop
              marginBottom
            />

            {!suksesskriterium.deaktiverteSuksesskriterieStatus.includes(
              ESuksesskriterieStatus.IKKE_RELEVANT
            ) && (
              <KravSuksesskriterieFlytRadioField
                fieldName='ikkeRelevantStatusFlyt'
                hopperOverTilFieldName='hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt'
                hopperOverTilError={hopperOverTilIkkeRelevantFeil}
                error={ikkeRelevantStatusFlytFeil}
                suksesskriterieStatus='Ikke relevant'
                value={ikkeRelevantStatusFlyt}
                setValue={setIkkeRelevantStatusFlyt}
                hopperOverTilIndex={hopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt}
                setHopperOverTilIndex={setHopperOverTilSuksesskriterieIndexForIkkeRelevantFlyt}
                index={index}
                suksesskriterier={fieldArrayRenderProps.form.values.suksesskriterier}
                fieldArrayRenderProps={fieldArrayRenderProps}
                scrollMarginTop={headerHeight + flytAccordionHeaderHeight}
                marginTop
                marginBottom
              />
            )}
          </Accordion.Content>
        </AccordionItem>
      )}
    </Accordion>
  )
}

export default KravSuksesskriterieAccordionField
