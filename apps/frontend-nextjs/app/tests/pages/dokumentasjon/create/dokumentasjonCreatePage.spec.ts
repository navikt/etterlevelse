import { etterlevelseDokumentasjonMapToFormVal } from '@/api/etterlevelseDokumentasjon/etterlevelseDokumentasjonApi'
import { EEtterlevelseDokumentFormConstants } from '@/constants/etterlevelseDokumentasjon/etterlevelseDokumentasjonForm/etterlevelseDokumentasjonFormConstants'
import {
  mockNomOrganisering,
  oppretteEtterlevelsesdokument,
} from '@/tests/utils/etterlevelsesdokument'
import { expect, frontendUrl, test } from '@/tests/utils/fixtures'
import {
  mockAdmin,
  mockIdent,
  mockKraveier,
  mockPersonvernombud,
  mockRead,
  mockUnauthorised,
  mockWrite,
} from '@/tests/utils/roller'

const roleScenarios = [
  { name: 'admin', mockUser: mockAdmin, canEditWithoutDocumentAccess: true },
  { name: 'kraveier', mockUser: mockKraveier, canEditWithoutDocumentAccess: false },
  { name: 'lesebruker', mockUser: mockRead, canEditWithoutDocumentAccess: false },
  { name: 'skrivebruker', mockUser: mockWrite, canEditWithoutDocumentAccess: false },
  {
    name: 'personvernombud',
    mockUser: mockPersonvernombud,
    canEditWithoutDocumentAccess: false,
  },
]

test.describe('Som en admin bruker skal jeg kunne', () => {
  test('trykke «Opprett nytt etterlevelsesdokument» på forsiden og deretter bli navigert til «Opprett nytt etterlevelsesdokument» siden', async ({
    context,
    page,
  }) => {
    await mockAdmin(page)

    await context.route('**/api/codelist?refresh=false', async (route) => {
      await route.fulfill({ json: { codelist: {} } })
    })
    await context.route('**/api/team?myTeams=true', async (route) => {
      await route.fulfill({
        json: {
          pageNumber: 0,
          pageSize: 20,
          pages: 0,
          numberOfElements: 0,
          totalElements: 0,
          content: [],
        },
      })
    })
    await context.route('**/nom/avdelinger', async (route) => {
      await route.fulfill({ json: [] })
    })
    await context.route('**/graphql', async (route) => {
      const requestBody = route.request().postDataJSON() as { operationName?: string }

      if (requestBody.operationName === 'getEtterlevelseDokumentasjoner') {
        await route.fulfill({
          json: {
            data: {
              etterlevelseDokumentasjoner: {
                pageNumber: 0,
                pageSize: 20,
                pages: 0,
                numberOfElements: 0,
                totalElements: 0,
                content: [],
              },
            },
          },
        })
        return
      }

      await route.fallback()
    })

    await page.goto(`${frontendUrl}/`, {
      waitUntil: 'domcontentloaded',
    })

    await expect(page).toHaveTitle(/Etterlevelse/)
    // Wait for hydration and user loading before interacting with the server-rendered button.
    await expect(page.getByRole('button', { name: mockIdent, exact: true })).toBeVisible()
    await page
      .getByRole('button', { name: 'Opprett nytt etterlevelsesdokument', exact: true })
      .click()

    // The dev server may compile the create route on first navigation
    await expect(page).toHaveURL(/\/dokumentasjon\/create$/, { timeout: 15000 })
    await expect(
      page.getByRole('heading', { name: 'Opprett nytt etterlevelsesdokument' })
    ).toBeVisible({ timeout: 15000 })
  })

  test('fylle ut miniumskriteriene for «Opprett nytt etterlevelsesdokument» skjemaet og deretter opprette det', async ({
    context,
    page,
  }) => {
    await mockAdmin(page)

    await context.route('**/api/codelist?refresh=false', async (route) => {
      await route.fulfill({
        json: {
          codelist: {
            RELEVANS: [
              {
                list: 'RELEVANS',
                code: 'BEHANDLER_PERSONOPPLYSNINGER',
                shortName: EEtterlevelseDokumentFormConstants.BEHANDLER_PERSONOPPLYSNINGER,
                description: 'Etterlevelsen behandler personopplysninger',
              },
            ],
          },
        },
      })
    })

    await context.route('**/api/team?myTeams=true', async (route) => {
      await route.fulfill({
        json: {
          pageNumber: 0,
          pageSize: 20,
          pages: 0,
          numberOfElements: 0,
          totalElements: 0,
          content: [],
        },
      })
    })

    await context.route('**/nom/avdelinger', async (route) => {
      await route.fulfill({
        json: [
          {
            id: oppretteEtterlevelsesdokument.departmentId,
            navn: oppretteEtterlevelsesdokument.departmentName,
          },
        ],
      })
    })

    await context.route(
      `**/nom/seksjon/avdeling/${oppretteEtterlevelsesdokument.departmentId}`,
      async (route) => {
        await route.fulfill({ json: [{ id: 'seksjon-1', navn: 'Seksjon 1' }] })
      }
    )
    await context.route('**/nom/enhet/seksjon/seksjon-1', async (route) => {
      await route.fulfill({ json: [] })
    })
    await context.route('**/nom/linjer', (route) => route.fulfill({ json: [] }))
    await context.route('**/nom/underenheter/*', (route) => route.fulfill({ json: [] }))
    await context.route('**/etterlevelsedokumentasjon', async (route) => {
      expect(route.request().method()).toBe('POST')
      expect(route.request().postDataJSON()).toMatchObject({
        title: oppretteEtterlevelsesdokument.title,
        beskrivelse: oppretteEtterlevelsesdokument.description,
        nomOrganisering: {
          nomAvdelingId: oppretteEtterlevelsesdokument.departmentId,
          avdelingNavn: oppretteEtterlevelsesdokument.departmentName,
          seksjoner: [{ nomSeksjonId: 'seksjon-1', nomSeksjonName: 'Seksjon 1' }],
          forEtterlevelseILinje: false,
        },
        resources: [mockIdent],
        varslingsadresser: [{ type: 'EPOST', adresse: oppretteEtterlevelsesdokument.email }],
      })

      await route.fulfill({ json: { id: oppretteEtterlevelsesdokument.id } })
    })

    await context.route(
      `**/api/etterlevelsedokumentasjon/${oppretteEtterlevelsesdokument.id}`,
      (route) =>
        route.fulfill({
          json: {
            ...etterlevelseDokumentasjonMapToFormVal({}),
            id: oppretteEtterlevelsesdokument.id,
            title: oppretteEtterlevelsesdokument.title,
            etterlevelseNummer: 1,
            etterlevelseDokumentVersjon: 1,
          },
        })
    )
    await context.route('**/graphql', async (route) => {
      if (route.request().postDataJSON().operationName !== 'getEtterlevelseDokumentasjonStats') {
        await route.fallback()
        return
      }
      await route.fulfill({
        json: {
          data: {
            etterlevelseDokumentasjon: {
              content: [{ stats: { relevantKrav: [], irrelevantKrav: [], utgaattKrav: [] } }],
            },
          },
        },
      })
    })
    await context.route(
      `**/documentrelation/todocument/${oppretteEtterlevelsesdokument.id}**`,
      (route) => route.fulfill({ json: [] })
    )
    for (const path of [
      '/pvkdokument/etterlevelsedokument/',
      '/behandlingenslivslop/etterlevelsedokument/',
      '/behandlingens-art-og-omfang/etterlevelsedokument/',
    ]) {
      await context.route(`**/api${path}${oppretteEtterlevelsesdokument.id}`, (route) =>
        route.fulfill({ status: 404 })
      )
    }
    await context.route('**/kravprioritylist?pageNumber=0&pageSize=100', (route) =>
      route.fulfill({
        json: {
          pageNumber: 0,
          pageSize: 100,
          pages: 0,
          numberOfElements: 0,
          totalElements: 0,
          content: [],
        },
      })
    )

    await page.goto(`${frontendUrl}/dokumentasjon/create`, { waitUntil: 'domcontentloaded' })

    await page.evaluate(() => {
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLElement) {
          const target = event.target
          setTimeout(() => {
            target.dataset.enterPrevented = String(event.defaultPrevented)
          }, 0)
        }
      })
    })

    const titleField = page.getByLabel('Navngi det nye dokumentet ditt')
    const relevanceCheckbox = page.getByRole('checkbox', {
      name: EEtterlevelseDokumentFormConstants.BEHANDLER_PERSONOPPLYSNINGER,
    })

    await expect(relevanceCheckbox).toBeVisible()
    await relevanceCheckbox.check()
    await titleField.fill('Første linje')
    await titleField.press('End')
    await titleField.press('Enter')
    await expect(titleField).toHaveValue('Første linje\n')
    await expect(titleField).toHaveAttribute('data-enter-prevented', 'false')
    await titleField.fill(oppretteEtterlevelsesdokument.title)
    await page
      .locator('#beskrivelse')
      .getByRole('textbox')
      .fill(oppretteEtterlevelsesdokument.description)
    await page.waitForTimeout(750)

    await page.getByRole('button', { name: 'Hva hvis jeg ikke finner person' }).click()
    const identField = page.getByLabel('Skriv inn Nav ident dersom du ikke finner person over')
    await identField.fill(mockIdent)
    await identField.press('Enter')
    await expect(identField).toHaveAttribute('data-enter-prevented', 'true')
    await page.locator('#resourcesData').getByRole('button', { name: 'Legg til' }).click()

    await page.getByRole('button', { name: 'Legg til epost' }).click()
    await page.getByRole('button', { name: 'Legg til Epost', exact: true }).click()
    await page.getByLabel('Avdeling').selectOption(oppretteEtterlevelsesdokument.departmentId)

    await expect(titleField).toHaveValue(oppretteEtterlevelsesdokument.title)

    const lineCompliance = page.getByRole('radiogroup', {
      name: 'Hvem har ansvar for etterlevelsen?',
    })
    const directorateRadio = lineCompliance.getByRole('radio', {
      name: 'Direktoratet',
      exact: true,
    })
    const lineRadio = lineCompliance.getByRole('radio', { name: 'Linje', exact: true })
    await expect(directorateRadio).toBeChecked()
    await directorateRadio.press('Enter')
    await expect(directorateRadio).toHaveAttribute('data-enter-prevented', 'true')
    await lineRadio.focus()
    await lineRadio.press('Space')
    await expect(lineRadio).toBeChecked()
    await lineRadio.press('ArrowLeft')
    await expect(directorateRadio).toBeChecked()
    const sectionSelect = page.getByRole('combobox', { name: 'Seksjon', exact: true })
    await sectionSelect.selectOption('seksjon-1')
    await sectionSelect.press('Enter')
    await expect(sectionSelect).toHaveAttribute('data-enter-prevented', 'true')
    await expect(page.getByRole('button', { name: 'Seksjon 1 slett', exact: true })).toBeVisible()
    await expect(page).toHaveURL(`${frontendUrl}/dokumentasjon/create`)
    await page.getByRole('button', { name: 'Opprett', exact: true }).press('Enter')

    await expect(page).toHaveURL(`${frontendUrl}/dokumentasjon/${oppretteEtterlevelsesdokument.id}`)
    await expect(
      page.getByRole('heading', {
        name: `E1.1 ${oppretteEtterlevelsesdokument.title}`,
        exact: true,
      })
    ).toBeVisible()
  })
})

test.describe('Ingen tilgang for uautoriserte brukere', () => {
  for (const [name, path] of [
    ['forsiden', '/'],
    ['oppretting', '/dokumentasjon/create'],
    ['lesing', `/dokumentasjon/${oppretteEtterlevelsesdokument.id}`],
    ['redigering', `/dokumentasjon/edit/${oppretteEtterlevelsesdokument.id}`],
  ]) {
    test(`bruker uten @nav.no-adresse har ikke tilgang til ${name}`, async ({ context, page }) => {
      await context.route('**/api/**', async (route) => {
        await route.fulfill({ status: 403 })
      })
      await context.route('**/graphql', async (route) => {
        await route.fulfill({ status: 403 })
      })
      await mockUnauthorised(page)

      // The authentication backend is outside this frontend test.
      await context.route('**/login?redirect_uri=**', async (route) => {
        await route.fulfill({
          status: 401,
          contentType: 'text/plain',
          body: 'Unauthorized',
        })
      })

      const pageUrl = `${frontendUrl}${path}`
      const loginResponse = page.waitForResponse(
        (response) => new URL(response.url()).pathname === '/login'
      )
      await page.goto(pageUrl, { waitUntil: 'domcontentloaded' })

      expect((await loginResponse).status()).toBe(401)
      await expect(page).toHaveURL(`${frontendUrl}/login?redirect_uri=${pageUrl}`)
      await expect(page.getByRole('main')).toHaveCount(0)
      await expect(page.getByRole('button', { name: mockIdent, exact: true })).toHaveCount(0)
    })
  }
})

test.describe('Tilgang til etterlevelsesdokumentasjon for alle brukerroller', () => {
  for (const role of roleScenarios) {
    test(`${role.name} kan opprette og lese, med forventet redigeringstilgang`, async ({
      context,
      page,
    }) => {
      await role.mockUser(page)

      await context.route('**/api/codelist?refresh=false', async (route) => {
        await route.fulfill({ json: { codelist: {} } })
      })

      await context.route('**/api/team?myTeams=true', async (route) => {
        await route.fulfill({
          json: {
            pageNumber: 0,
            pageSize: 20,
            pages: 0,
            numberOfElements: 0,
            totalElements: 0,
            content: [],
          },
        })
      })

      await context.route('**/nom/avdelinger', async (route) => {
        await route.fulfill({ json: [] })
      })

      await context.route(
        `**/api/etterlevelsedokumentasjon/${oppretteEtterlevelsesdokument.id}`,
        async (route) => {
          await route.fulfill({
            json: {
              id: oppretteEtterlevelsesdokument.id,
              title: oppretteEtterlevelsesdokument.title,
              beskrivelse: oppretteEtterlevelsesdokument.description,
              status: 'UNDER_ARBEID',
              etterlevelseNummer: 1,
              nomOrganisering: mockNomOrganisering,
              etterlevelseDokumentVersjon: 1,
              resources: [],
              resourcesData: [],
              teams: [],
              teamsData: [],
              risikoeiere: [],
              risikoeiereData: [],
              relevantFor: [
                {
                  list: 'RELEVANS',
                  code: 'BEHANDLER_PERSONOPPLYSNINGER',
                  shortName: EEtterlevelseDokumentFormConstants.BEHANDLER_PERSONOPPLYSNINGER,
                  description: 'Etterlevelsen behandler personopplysninger',
                },
              ],
              varslingsadresser: [{ type: 'EPOST', adresse: oppretteEtterlevelsesdokument.email }],
              hasCurrentUserAccess: false,
            },
          })
        }
      )
      await context.route(
        `**/documentrelation/todocument/${oppretteEtterlevelsesdokument.id}**`,
        async (route) => {
          await route.fulfill({ json: [] })
        }
      )
      await context.route(
        `**/pvkdokument/etterlevelsedokument/${oppretteEtterlevelsesdokument.id}`,
        async (route) => {
          await route.fulfill({ status: 404 })
        }
      )
      await context.route(
        `**/behandlingenslivslop/etterlevelsedokument/${oppretteEtterlevelsesdokument.id}`,
        async (route) => {
          await route.fulfill({ status: 404 })
        }
      )
      await context.route(
        `**/behandlingens-art-og-omfang/etterlevelsedokument/${oppretteEtterlevelsesdokument.id}`,
        async (route) => {
          await route.fulfill({ status: 404 })
        }
      )
      await context.route('**/kravprioritylist?pageNumber=0&pageSize=100', async (route) => {
        await route.fulfill({
          json: {
            pageNumber: 0,
            pageSize: 100,
            pages: 0,
            numberOfElements: 0,
            totalElements: 0,
            content: [],
          },
        })
      })

      await context.route('**/graphql', async (route) => {
        const requestBody = route.request().postDataJSON() as { operationName?: string }

        if (requestBody.operationName === 'getEtterlevelseDokumentasjonStats') {
          await route.fulfill({
            json: {
              data: {
                etterlevelseDokumentasjon: {
                  content: [{ stats: { relevantKrav: [], irrelevantKrav: [], utgaattKrav: [] } }],
                },
              },
            },
          })
          return
        }

        await route.fallback()
      })

      await page.goto(`${frontendUrl}/dokumentasjon/create`, {
        waitUntil: 'domcontentloaded',
      })
      await expect(
        page.getByRole('heading', { name: 'Opprett nytt etterlevelsesdokument' })
      ).toBeVisible()

      await page.goto(`${frontendUrl}/dokumentasjon/${oppretteEtterlevelsesdokument.id}`, {
        waitUntil: 'domcontentloaded',
      })
      await expect(
        page.getByRole('heading', { name: `E1.1 ${oppretteEtterlevelsesdokument.title}` })
      ).toBeVisible()

      await page.getByRole('button', { name: 'Etterlevelse' }).click()
      await expect(page.getByRole('menuitem', { name: 'Eksporter til Word' })).toBeVisible()

      const editDocumentLink = page.getByRole('menuitem', {
        name: 'Rediger dokumentegenskaper',
      })
      if (role.canEditWithoutDocumentAccess) {
        await expect(editDocumentLink).toBeVisible()
      } else {
        await expect(editDocumentLink).toHaveCount(0)
      }

      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Les mer om dette dokumentet' }).click()

      if (role.canEditWithoutDocumentAccess) {
        await expect(
          page.getByRole('link', { name: oppretteEtterlevelsesdokument.email })
        ).toBeVisible()
      } else {
        await expect(
          page.getByText(/Trenger du tilgang til å redigere dette dokumentet/)
        ).toBeVisible()
        await expect(
          page.getByRole('link', { name: oppretteEtterlevelsesdokument.email })
        ).toHaveCount(0)
      }
    })
  }
})
