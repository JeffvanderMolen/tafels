import { expect, test, type Page } from '@playwright/test'
import { FIXTURE_URL, currentQuestion, setupCode, typeWithKeyboard } from './helpers'

/** Haal de taalkeuze weg, zoals bij een installatie van voor de taalkeuze. */
async function forgetLanguage(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('tafelheld')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          const store = db.transaction('meta', 'readwrite').objectStore('meta')
          const get = store.get('main')
          get.onsuccess = () => {
            const { language: _language, ...rest } = get.result
            const put = store.put(rest)
            put.onsuccess = () => {
              db.close()
              resolve()
            }
          }
        }
      }),
  )
}

test.describe('op een Engelse iPad', () => {
  test.use({ locale: 'en-GB' })

  test('start een nieuwe installatie in het Engels', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: 'Hi!' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Start the starting test' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('geeft feedback en hulp in het Engels', async ({ page }) => {
    await page.goto(FIXTURE_URL)
    await page.getByRole('button', { name: 'Start your lesson' }).click()
    await expect(page.getByTestId('question')).toBeVisible()
    const q = await currentQuestion(page)
    await typeWithKeyboard(page, q.answer + 1)
    await expect(page.getByRole('heading', { name: 'Almost!' })).toBeVisible()
    await expect(page.getByText(`The answer is ${q.answer}. This sum will come back soon.`)).toBeVisible()
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByRole('button', { name: 'Check' })).toBeVisible()
  })

  test('houdt een bestaande installatie van voor de taalkeuze Nederlands', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { name: 'Hi!' })).toBeVisible()
    await forgetLanguage(page)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Hoi!' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  })
})

test('de ouder kiest Engels en dat blijft zo na herladen', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await expect(page.getByRole('button', { name: 'Start je les' })).toBeVisible()
  await setupCode(page, '2580')

  const language = page.getByRole('group', { name: 'Taal · Language' })
  await expect(language.getByRole('button', { name: 'Nederlands' })).toHaveAttribute('aria-pressed', 'true')
  await language.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Parent area' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tables 1 to 10' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  await expect(page.getByRole('button', { name: 'Start your lesson' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Learning path' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start your lesson' })).toBeVisible()

  // Het leerpad gebruikt de vertaalde stappen van het pakket.
  await page.getByRole('button', { name: 'Learning path' }).click()
  await expect(page.getByRole('heading', { name: 'Your learning path' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The new ten' })).toBeVisible()
})

/** Geen enkel scherm mag breder worden dan de iPad door langere teksten. */
async function expectNoSideScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

const LANGUAGES = [
  { locale: 'de-DE', hello: 'Hallo!', placement: 'Starte den Einstiegstest', start: 'Starte deine Übung', almost: 'Fast!', answer: 'Die Antwort ist', next: 'Weiter', parents: 'Für Eltern', settings: 'Einstellungen' },
  { locale: 'fr-FR', hello: 'Salut !', placement: 'Commence le test de départ', start: 'Commence ta leçon', almost: 'Presque !', answer: 'La réponse est', next: 'Suivant', parents: 'Pour les parents', settings: 'Réglages' },
  { locale: 'pt-BR', hello: 'Oi!', placement: 'Comece o teste inicial', start: 'Comece sua lição', almost: 'Quase!', answer: 'A resposta é', next: 'Continuar', parents: 'Para os pais', settings: 'Configurações' },
  { locale: 'es-ES', hello: '¡Hola!', placement: 'Empieza la prueba inicial', start: 'Empieza tu lección', almost: '¡Casi!', answer: 'La respuesta es', next: 'Seguir', parents: 'Para padres', settings: 'Ajustes' },
]

for (const lang of LANGUAGES) {
  test.describe(`op een iPad in ${lang.locale}`, () => {
    test.use({ locale: lang.locale })

    test('start in die taal, zonder dat het scherm breder wordt', async ({ page }) => {
      await page.goto('./')
      await expect(page.getByRole('heading', { name: lang.hello })).toBeVisible()
      await expect(page.getByRole('button', { name: lang.placement })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', lang.locale.slice(0, 2))
      await expectNoSideScroll(page)
    })

    test('geeft feedback in die taal en past ook in de les', async ({ page }) => {
      await page.goto(FIXTURE_URL)
      await expectNoSideScroll(page)
      await page.getByRole('button', { name: lang.start }).click()
      await expect(page.getByTestId('question')).toBeVisible()
      const q = await currentQuestion(page)
      await typeWithKeyboard(page, q.answer + 1)
      await expect(page.getByRole('heading', { name: lang.almost })).toBeVisible()
      await expect(page.getByText(`${lang.answer} ${q.answer}.`)).toBeVisible()
      await expectNoSideScroll(page)
      await page.getByRole('button', { name: lang.next }).click()
    })
  })
}
