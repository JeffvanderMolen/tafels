import { expect, test, type Page } from '@playwright/test'
import { FIXTURE_URL, currentQuestion, playLessonAllCorrect, setupCode, typeWithKeyboard } from './helpers'

/** Kies in het ouderdeel een oefenpakket en ga terug naar huis. */
async function choosePackage(page: Page, title: string, firstTime = true) {
  if (firstTime) await setupCode(page, '2580')
  await page.getByRole('group', { name: 'Oefenpakket' }).getByRole('button', { name: title }).click()
  await expect(page.getByRole('group', { name: 'Oefenpakket' }).getByRole('button', { name: title })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Klaar' }).click()
}

test('met het pakket Deelsommen bestaat de les uit deelsommen', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Deelsommen 1 t/m 10')

  await page.getByRole('button', { name: 'Start je les' }).click()
  // Nog geen deelsommen geoefend: drie nieuwe, door 1, 2, 5 of 10.
  await expect(page.getByTestId('count')).toHaveText('0/3')
  for (let i = 0; i < 3; i++) {
    const q = await currentQuestion(page)
    expect(q.form).toBe('div')
    expect([1, 2, 5, 10]).toContain(q.b)
    await expect(page.getByTestId('sum')).toContainText(`${q.a * q.b} : ${q.b} =`)
    await typeWithKeyboard(page, q.answer)
    const verder = page.getByRole('button', { name: 'Verder' })
    await verder.click()
    await expect(verder).toBeHidden()
  }
  await expect(page.getByTestId('score')).toHaveText('3/3')
})

test('leerpad, delen oefenen en overzicht volgen het pakket', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Deelsommen 1 t/m 10')

  await page.getByRole('button', { name: 'Leerpad' }).click()
  await expect(page.getByTestId('path-package')).toHaveText('Deelsommen 1 t/m 10')
  await expect(page.getByTestId('island-deelBasis')).toHaveAttribute('data-status', 'current')
  await expect(page.getByTestId('island-deelNieuw-count')).toHaveText('0 van 40')
  await expect(page.getByTestId('island-nieuweTien')).toHaveCount(0)
  await page.getByRole('button', { name: 'Naar huis' }).click()

  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await expect(page.getByRole('heading', { name: 'Waardoor wil je delen?' })).toBeVisible()
  await page.getByRole('button', { name: 'Delen door 7' }).click()
  const first = await currentQuestion(page)
  expect(first).toMatchObject({ a: 1, b: 7, form: 'div', answer: 1 })
  await expect(page.getByTestId('sum')).toContainText('7 : 7 =')
  await page.getByRole('button', { name: 'Stoppen' }).click()

  await page.getByRole('button', { name: 'Voor ouders' }).click()
  for (const d of '2580') await page.getByRole('button', { name: `Cijfer ${d}` }).click()
  await page.getByRole('button', { name: 'Bevestig code' }).click()
  await expect(page.getByTestId('overview-package')).toHaveText('Deelsommen 1 t/m 10')
  await expect(page.getByTestId('fact-grid').getByRole('button', { name: /^56 : 8:/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Af en toe een deelsom' })).toHaveCount(0)
})

test('terug naar de tafels: de voortgang van beide pakketten blijft staan', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Deelsommen 1 t/m 10')
  await page.getByRole('button', { name: 'Start je les' }).click()
  await playLessonAllCorrect(page)
  await page.getByRole('button', { name: 'Naar huis' }).click()

  await page.getByRole('button', { name: 'Voor ouders' }).click()
  for (const d of '2580') await page.getByRole('button', { name: `Cijfer ${d}` }).click()
  await page.getByRole('button', { name: 'Bevestig code' }).click()
  await expect(page.getByTestId('weakest').locator('li')).toHaveCount(3)
  await choosePackage(page, 'Tafels 1 t/m 10', false)

  // De tafels gaan verder waar ze waren: alle 100 sommen uit de fixture staan nog klaar.
  await page.getByRole('button', { name: 'Nog een rondje' }).click()
  const q = await currentQuestion(page)
  // Een keersom, soms als vleksom. Geen deelsom meer.
  expect(['mul', 'gapRight', 'gapLeft']).toContain(q.form)
  await page.getByRole('button', { name: 'Stoppen' }).click()
  await page.getByRole('button', { name: 'Leerpad' }).click()
  await expect(page.getByTestId('path-package')).toHaveText('Tafels 1 t/m 10')
  await expect(page.getByTestId('island-basis-count')).toHaveText('0 van 36')
})

test('met het pakket Tafels 11 en 12 komen alleen de tafels van 11 en 12', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await setupCode(page, '2580')
  await page.getByRole('group', { name: 'Oefenpakket' }).getByRole('button', { name: 'Tafels 11 en 12' }).click()
  // Een vast pakket: de ouder kiest hier geen tafels, en er zijn geen losse deelsommen.
  await expect(page.getByRole('group', { name: 'Tafels', exact: true })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Af en toe een deelsom' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Klaar' }).click()

  await page.getByRole('button', { name: 'Start je les' }).click()
  await expect(page.getByTestId('count')).toHaveText('0/3')
  for (let i = 0; i < 3; i++) {
    const q = await currentQuestion(page)
    expect(q.a === 11 || q.b === 11).toBe(true)
    await typeWithKeyboard(page, q.answer)
    const verder = page.getByRole('button', { name: 'Verder' })
    await verder.click()
    await expect(verder).toBeHidden()
  }
  await expect(page.getByTestId('score')).toHaveText('3/3')
  await page.getByRole('button', { name: 'Naar huis' }).click()

  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await expect(page.getByRole('button', { name: /^Tafel van/ })).toHaveCount(2)
  await page.getByRole('button', { name: 'Tafel van 12' }).click()
  await expect(page.getByTestId('sum')).toContainText('1 × 12 =')
  // Twaalf keer tien: drie cijfers intikken moet lukken.
  for (let i = 0; i < 9; i++) {
    const q = await currentQuestion(page)
    await typeWithKeyboard(page, q.answer)
    const verder = page.getByRole('button', { name: 'Verder' })
    await verder.click()
    await expect(verder).toBeHidden()
  }
  await expect(page.getByTestId('sum')).toContainText('10 × 12 =')
  await typeWithKeyboard(page, 120)
  await expect(page.getByTestId('answer')).toHaveText('120')
  await page.getByRole('button', { name: 'Stoppen' }).click()

  await page.getByRole('button', { name: 'Leerpad' }).click()
  await expect(page.getByTestId('island-elf')).toHaveAttribute('data-status', 'current')
  await expect(page.getByTestId('island-twaalf-count')).toHaveText('0 van 20')
  await page.getByRole('button', { name: 'Naar huis' }).click()

  await page.getByRole('button', { name: 'Voor ouders' }).click()
  for (const d of '2580') await page.getByRole('button', { name: `Cijfer ${d}` }).click()
  await page.getByRole('button', { name: 'Bevestig code' }).click()
  await expect(page.getByTestId('overview-package')).toHaveText('Tafels 11 en 12')
  await expect(page.getByTestId('stat-known')).toContainText('/40')
  await expect(page.getByTestId('stat-newten')).toHaveCount(0)
  await expect(page.getByTestId('fact-grid').getByRole('button')).toHaveCount(40)
  await expect(page.getByTestId('fact-grid').getByRole('button', { name: /^12 × 7:/ })).toBeVisible()
  // De zwakste sommen komen alleen uit dit pakket, niet uit de tafels 1 t/m 10 van de fixture.
  for (const text of await page.getByTestId('weakest').locator('li > span:first-child').allTextContents()) {
    expect(text).toMatch(/\b1[12]\b/)
  }
})

test('met het pakket Gemengd bevat de toets keer- en deelsommen', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Gemengd keer en delen')
  await page.getByRole('button', { name: 'Leerpad' }).click()
  await expect(page.getByTestId('island-deelGekend')).toBeVisible()
  await page.getByRole('button', { name: 'Naar huis' }).click()

  await page.getByRole('button', { name: 'Toets oefenen' }).click()
  const forms = new Set<string>()
  const question = page.getByTestId('question')
  await expect(question).toBeVisible()
  for (let i = 0; i < 30; i++) {
    const q = await currentQuestion(page)
    forms.add(q.form ?? '')
    const index = await question.getAttribute('data-index')
    await typeWithKeyboard(page, q.answer)
    await expect(page.locator(`[data-testid="question"][data-index="${index}"]`)).toHaveCount(0)
  }
  expect([...forms].sort()).toEqual(['div', 'mul'])
  await expect(page.getByTestId('test-score')).toContainText('30')
})

test('met het pakket Tafels 15 en 20 begint de les met de tafel van 20', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Tafels 15 en 20')
  await page.getByRole('button', { name: 'Start je les' }).click()
  await expect(page.getByTestId('count')).toHaveText('0/3')
  const q = await currentQuestion(page)
  expect(q.a === 20 || q.b === 20).toBe(true)
  await page.getByRole('button', { name: 'Stoppen' }).click()

  await page.getByRole('button', { name: 'Voor ouders' }).click()
  for (const d of '2580') await page.getByRole('button', { name: `Cijfer ${d}` }).click()
  await page.getByRole('button', { name: 'Bevestig code' }).click()
  await expect(page.getByText('Bij Tafels 15 en 20 komt daar 2 seconden bij.')).toBeVisible()
  await expect(page.getByTestId('fact-grid').getByRole('button')).toHaveCount(40)
})

test('met het pakket Tafels 11 t/m 20 kan het kind elke tafel van 11 tot en met 20 oefenen', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Tafels 11 t/m 20')
  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await expect(page.getByRole('button', { name: /^Tafel van/ })).toHaveCount(10)
  await page.getByRole('button', { name: 'Tafel van 17' }).click()
  await expect(page.getByTestId('sum')).toContainText('1 × 17 =')
  await page.getByRole('button', { name: 'Stoppen' }).click()
  await page.getByRole('button', { name: 'Leerpad' }).click()
  await expect(page.getByTestId('island-elfTwaalf')).toHaveAttribute('data-status', 'current')
  await expect(page.getByTestId('island-groteToetsklaar-count')).toHaveText('0 van 200')
})

test('met het pakket Tafels tot en met 100 komen keer tien en de tafel van 25', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await choosePackage(page, 'Tafels tot en met 100')
  await page.getByRole('button', { name: 'Start je les' }).click()
  const q = await currentQuestion(page)
  // Een van de drie nieuwe sommen: 13 × 10, 10 × 13 of 24 × 10.
  expect(['13x10', '10x13', '24x10']).toContain(q.key)
  await typeWithKeyboard(page, q.answer)
  await expect(page.getByRole('button', { name: 'Verder' })).toBeVisible()
  await page.getByRole('button', { name: 'Verder' }).click()
  await page.getByRole('button', { name: 'Stoppen' }).click()

  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await expect(page.getByRole('button', { name: /^Tafel van/ })).toHaveCount(2)
  await page.getByRole('button', { name: 'Tafel van 25' }).click()
  await expect(page.getByTestId('sum')).toContainText('1 × 25 =')
  await page.getByRole('button', { name: 'Stoppen' }).click()

  await page.getByRole('button', { name: 'Voor ouders' }).click()
  for (const d of '2580') await page.getByRole('button', { name: `Cijfer ${d}` }).click()
  await page.getByRole('button', { name: 'Bevestig code' }).click()
  await expect(page.getByTestId('fact-grid').getByRole('button')).toHaveCount(60)
  await expect(page.getByTestId('fact-grid').getByRole('button', { name: /^10 × 45:/ })).toBeVisible()
})
