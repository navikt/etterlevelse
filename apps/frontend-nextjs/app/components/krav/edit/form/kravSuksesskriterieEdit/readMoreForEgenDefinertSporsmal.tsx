import { List, ReadMore } from '@navikt/ds-react'

const ReadMoreForEgenDefinertSporsmal = () => (
  <ReadMore header='Lær mer om bruk av egendefinerte spørsmål'>
    Du kan bruke egendefinerte spørsmål og svar for å hjelpe etterleveren å komme til bunns i
    vurderingen av hvorvidt suksesskriteriet etterleves. Egendefinerte spørsmål kan være til hjelp
    der suksesskriteriet enkelt kan omformuleres til et spørsmål med forutsigbare svar som har noe å
    si for hvorvidt suksesskriteriet etterleves. Etterlevere slipper så lange eller gjentakende
    fritekstsvar.
    <br />
    <br />
    Du kan opprette spørsmål der enkelte svar styrer om suksesskriteriet blir satt til oppfylt, ikke
    oppfylt eller ikke relevant. Du kan velge følgende typer spørsmål (og definere svar på):
    <br />
    <br />
    <List as='ul'>
      <List.Item>Ja/Nei spørsmål</List.Item>
      <List.Item>
        Egendefinert spørsmål med to eller flere valg, der etterlever kun får velge ett
      </List.Item>
      <List.Item>
        Egendefinert spørsmål der etterlever bruker avkrysningsboks for å vise hvilke svar som
        stemmer. Her kan etterlever velge ingen, ett eller flere av valgene.
      </List.Item>
    </List>
    <br />
    <br />
    Så velger du om enkelte eller samlede svar på spørsmålet vil bety at
    <br />
    <br />
    <List as='ul'>
      <List.Item>suksesskriteriet er oppfylt</List.Item>
      <List.Item>suksesskriteriet er ikke oppfylt</List.Item>
      <List.Item>
        suksesskriteriet er ikke relevant (dersom du har valgt “ikke relevant” som mulig svar)
      </List.Item>
    </List>
    <br />
    <br />
    Du kan også velge om enkelte svar på spørsmålet vil kreve en tekstlig begrunnelse eller ei.
    <br />
    <br />
    Anbefalinger:
    <br />
    <br />
    <List as='ul'>
      <List.Item>
        (Helst) ikke opprett egendefinerte spørsmål der ingen av svarene vil ha betydning hvorvidt
        suksesskriteriet, etterleves.{' '}
      </List.Item>
      <List.Item>
        (Helst) ikke legg inn flere spørsmål på rad, da den sammenhengende logikken mellom spørsmål
        og konsekvensene av svar på spørsmålene fort kan bli uoversiktlig for både deg og
        etterleveren.
      </List.Item>
    </List>
  </ReadMore>
)

export default ReadMoreForEgenDefinertSporsmal
