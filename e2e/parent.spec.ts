import { expect, test } from '@playwright/test'
import { FIXTURE_URL, enterCode, playLessonAllCorrect, setupCode } from './helpers'

test.describe('oudercode', () => {
  test('instellen, daarna openen met de juiste code en niet met een foute', async ({ page }) => {
    await page.goto('./')
    const recovery = await setupCode(page, '2580')
    expect(recovery).toMatch(/^[A-Z0-9]{4} [A-Z0-9]{4} [A-Z0-9]{4}$/)
    await page.getByRole('button', { name: 'Klaar' }).click()

    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await enterCode(page, '1357')
    await expect(page.getByRole('alert')).toHaveText('Deze code klopt niet. Nog 4 pogingen.')
    await enterCode(page, '2580')
    await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
  })

  test('weigert zwakke codes en codes die niet overeenkomen', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await enterCode(page, '1234')
    await expect(page.getByRole('alert')).toContainText('te makkelijk')
    await enterCode(page, '2580')
    await enterCode(page, '2581')
    await expect(page.getByRole('alert')).toContainText('niet hetzelfde')
    await expect(page.getByText('Kies een oudercode')).toBeVisible()
  })

  test('na 5 fouten een wachttijd die blijft na herladen', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-03-02T15:00:00+01:00') })
    await page.goto('./')
    await setupCode(page, '2580')
    await page.getByRole('button', { name: 'Klaar' }).click()

    await page.getByRole('button', { name: 'Voor ouders' }).click()
    for (let i = 0; i < 5; i++) {
      await enterCode(page, '1357')
      await expect(page.getByRole('alert')).not.toHaveText('Even bezig…')
    }
    await expect(page.getByRole('alert')).toHaveText('Te vaak een verkeerde code. Probeer het over 1 minuut opnieuw.')

    await page.reload()
    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await expect(page.getByRole('alert')).toContainText('Te vaak een verkeerde code')
    await expect(page.getByRole('button', { name: 'Cijfer 2' })).toBeDisabled()

    await page.clock.fastForward(61_000)
    await expect(page.getByRole('button', { name: 'Cijfer 2' })).toBeEnabled()
    await enterCode(page, '2580')
    await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
  })

  test('met de herstelcode stel je een nieuwe code in', async ({ page }) => {
    await page.goto('./')
    const recovery = await setupCode(page, '2580')
    await page.getByRole('button', { name: 'Klaar' }).click()

    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await page.getByRole('button', { name: 'Code vergeten?' }).click()
    await page.getByLabel('Herstelcode').fill(recovery.toLowerCase())
    await page.getByRole('button', { name: 'Verder' }).click()
    await enterCode(page, '7391')
    await enterCode(page, '7391')
    await expect(page.getByTestId('recovery-code')).toBeVisible()
    await page.getByRole('button', { name: 'Ik heb hem bewaard' }).click()
    await page.getByRole('button', { name: 'Klaar' }).click()

    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await enterCode(page, '7391')
    await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
  })

  test('code wijzigen: huidige code, dan twee keer de nieuwe', async ({ page }) => {
    await page.goto('./')
    await setupCode(page, '2580')
    await page.getByRole('button', { name: 'Code wijzigen' }).click()
    await enterCode(page, '2580')
    await enterCode(page, '7391')
    await enterCode(page, '7391')
    await expect(page.getByText('De oudercode is gewijzigd.')).toBeVisible()
    await page.getByRole('button', { name: 'Klaar' }).click()
    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await enterCode(page, '7391')
    await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
  })

  test('sluit automatisch na 5 minuten niets doen en bij wisselen van app', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-03-02T15:00:00+01:00') })
    await page.goto('./')
    await setupCode(page, '2580')
    await page.clock.fastForward('04:50')
    await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
    await page.clock.fastForward('00:15')
    await expect(page.getByRole('button', { name: 'Start de instaptoets' })).toBeVisible()

    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await enterCode(page, '2580')
    await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(page.getByRole('button', { name: 'Start de instaptoets' })).toBeVisible()
  })
})

test.describe('instellingen', () => {
  test('naam en lessen per dag blijven na herladen', async ({ page }) => {
    await page.goto(FIXTURE_URL)
    await setupCode(page, '2580')
    await page.getByLabel('Naam').fill('Testkind')
    await page.getByRole('group', { name: 'Lessen per dag' }).getByRole('button', { name: '1', exact: true }).click()
    await page.getByRole('button', { name: 'Klaar' }).click()
    await expect(page.getByRole('heading', { name: 'Hoi Testkind!' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Hoi Testkind!' })).toBeVisible()
    await page.getByRole('button', { name: 'Start je les' }).click()
    await playLessonAllCorrect(page)
    await expect(page.getByRole('button', { name: 'Nog een rondje' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Naar huis' }).click()
    await expect(page.getByRole('button', { name: 'Morgen weer!' })).toBeDisabled()
  })
})

test.describe('gegevens', () => {
  test('deelt de back-up als bestand via het deelmenu van de iPad', async ({ page }) => {
    await page.addInitScript(() => {
      const shared: { name: string; type: string }[] = []
      Object.assign(window, { __shared: shared })
      Object.assign(navigator, {
        canShare: (data: ShareData) => Array.isArray(data.files) && data.files.length > 0,
        share: async (data: ShareData) => {
          for (const f of data.files ?? []) shared.push({ name: f.name, type: f.type })
        },
      })
    })
    await page.goto('./')
    await setupCode(page, '2580')
    await page.getByRole('button', { name: 'Back-up maken' }).click()
    await expect(page.getByText('Back-up gemaakt.')).toBeVisible()
    const shared = await page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared)
    expect(shared).toEqual([{ name: expect.stringMatching(/\.backup\.json$/), type: 'application/json' }])
  })

  test('back-up terugzetten in een lege browser geeft dezelfde voortgang', async ({ page, browser }) => {
    // Zonder deelmenu valt de app terug op een download.
    await page.addInitScript(() => Object.assign(navigator, { canShare: undefined, share: undefined }))
    await page.goto(FIXTURE_URL)
    await page.getByRole('button', { name: 'Start je les' }).click()
    await playLessonAllCorrect(page)
    await page.getByRole('button', { name: 'Naar huis' }).click()
    const stars = await page.getByTestId('home-stars').textContent()

    await setupCode(page, '2580')
    await page.getByLabel('Naam').fill('Testkind')
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Back-up maken' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toMatch(/^tafelheld-\d{4}-\d{2}-\d{2}\.backup\.json$/)
    const file = await download.path()

    // Een lege browser, zonder fixture.
    const empty = await browser.newContext({ viewport: page.viewportSize()!, locale: 'nl-NL' })
    const fresh = await empty.newPage()
    await fresh.goto('./')
    await expect(fresh.getByTestId('home-stars')).toHaveText('0')
    await setupCode(fresh, '4826')
    await fresh.getByTestId('backup-input').setInputFiles(file)
    await fresh.getByRole('button', { name: 'Ja, terugzetten' }).click()
    await expect(fresh.getByText('Back-up teruggezet.')).toBeVisible()
    await fresh.getByRole('button', { name: 'Klaar' }).click()

    await expect(fresh.getByTestId('home-stars')).toHaveText(stars!)
    await expect(fresh.getByTestId('home-streak')).toHaveText('1')
    await expect(fresh.getByRole('heading', { name: 'Hoi Testkind!' })).toBeVisible()

    // De oudercode uit de back-up geldt weer.
    await fresh.getByRole('button', { name: 'Voor ouders' }).click()
    await enterCode(fresh, '2580')
    await expect(fresh.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
    await empty.close()
  })

  test('weigert een bestand dat geen back-up is', async ({ page }) => {
    await page.goto('./')
    await setupCode(page, '2580')
    await page.getByTestId('backup-input').setInputFiles({
      name: 'iets.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"hallo":"wereld"}'),
    })
    await expect(page.getByText('Dit bestand is geen back-up van Tafelheld.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ja, terugzetten' })).toHaveCount(0)
  })

  test('alles wissen na bevestiging', async ({ page }) => {
    await page.goto(FIXTURE_URL)
    await page.getByRole('button', { name: 'Start je les' }).click()
    await playLessonAllCorrect(page)
    await page.getByRole('button', { name: 'Naar huis' }).click()
    await setupCode(page, '2580')
    await page.getByRole('button', { name: 'Alles wissen' }).click()
    await page.getByRole('button', { name: 'Annuleren' }).click()
    await page.getByRole('button', { name: 'Alles wissen' }).click()
    await page.getByRole('button', { name: 'Ja, alles wissen' }).click()

    await expect(page.getByTestId('home-stars')).toHaveText('0')
    await page.getByRole('button', { name: 'Voor ouders' }).click()
    await expect(page.getByText('Kies een oudercode')).toBeVisible()
  })

  test('toont of blijvende opslag aan staat', async ({ page }) => {
    await page.goto('./')
    await setupCode(page, '2580')
    await expect(page.getByTestId('persist-status')).toContainText('Blijvende opslag:')
  })
})
