import { expect, test } from '@playwright/test'
import { FIXTURE_URL, currentQuestion, playLessonAllCorrect, playQuiz, setupCode, typeWithKeyboard } from './helpers'

test.describe('instaptoets', () => {
  test('de eerste keer begint met een korte instaptoets zonder klok', async ({ page }) => {
    await page.goto('./')
    await expect(page.getByRole('button', { name: 'Leerpad' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Start de instaptoets' }).click()

    await expect(page.getByTestId('count')).toHaveText('0/30')
    await expect(page.getByTestId('clock')).toHaveCount(0)
    await expect(page.getByText(/\d+:\d\d/)).toHaveCount(0)

    const asked = await playQuiz(page, (i) => i % 4 === 0)
    expect(asked).toBe(30)
    await expect(page.getByRole('heading', { name: 'Klaar!' })).toBeVisible()
    await page.getByRole('button', { name: 'Naar huis' }).click()

    await expect(page.getByRole('button', { name: 'Start je les' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Leerpad' })).toBeVisible()
    await expect(page.getByTestId('home-streak')).toHaveText('1')

    // Na herladen blijft de plaatsing staan: geen tweede instaptoets.
    await page.reload()
    await expect(page.getByRole('button', { name: 'Start je les' })).toBeVisible()
  })

  test('stoppen halverwege bewaart niets en laat de instaptoets staan', async ({ page }) => {
    await page.goto('./')
    await page.getByRole('button', { name: 'Start de instaptoets' }).click()
    await playQuiz(page, () => false, 3)
    await page.getByRole('button', { name: 'Stoppen' }).click()
    await expect(page.getByRole('button', { name: 'Start de instaptoets' })).toBeVisible()
  })
})

test.describe('toetsmodus', () => {
  test('een toets met een vast aantal sommen heeft een klok, geen hulp en een uitslag', async ({ page }) => {
    await page.goto(FIXTURE_URL)
    await page.getByRole('button', { name: 'Toets oefenen' }).click()
    await expect(page.getByTestId('clock')).toBeVisible()
    await expect(page.getByTestId('count')).toHaveText('0/30')

    // Na een fout antwoord geen hulp en geen herkansing: meteen de volgende som.
    const first = await currentQuestion(page)
    await typeWithKeyboard(page, first.answer + 1)
    await expect(page.getByTestId('count')).toHaveText('1/30')
    await expect(page.getByRole('button', { name: 'Verder' })).toHaveCount(0)
    await expect(page.getByText('Bijna!')).toHaveCount(0)

    await playQuiz(page, (i) => i === 4)
    await expect(page.getByRole('heading', { name: 'Toets klaar!' })).toBeVisible()
    await expect(page.getByTestId('test-score')).toHaveText('28/30')
    await expect(page.getByTestId('test-time')).toHaveText(/^\d+:\d\d$/)
    await expect(page.getByTestId('missed').locator('span')).toHaveCount(2)
    await expect(page.getByText('Je eerste toets.')).toBeVisible()

    // Tweede poging, alles goed: vergeleken met de eigen vorige poging.
    await page.getByRole('button', { name: 'Nog een toets' }).click()
    await playQuiz(page)
    await expect(page.getByRole('heading', { name: 'Nieuw record!' })).toBeVisible()
    await expect(page.getByTestId('test-score')).toHaveText('30/30')
    await expect(page.getByText(/Je vorige beste was 28 van 30 goed/)).toBeVisible()
  })

  test('een tempotoets stopt als de tijd om is', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-03-02T15:00:00+01:00') })
    await page.goto(FIXTURE_URL)
    await setupCode(page, '2580')
    await page.getByRole('button', { name: 'Tempotoets' }).click()
    await page.getByRole('button', { name: '1 min' }).click()
    await page.getByRole('button', { name: 'Klaar' }).click()

    await page.getByRole('button', { name: 'Toets oefenen' }).click()
    await expect(page.getByTestId('clock')).toContainText('1:00')
    await playQuiz(page, () => false, 5)
    await expect(page.getByTestId('count')).toHaveText('5 gedaan')
    await page.clock.fastForward('01:01')

    await expect(page.getByRole('heading', { name: 'Toets klaar!' })).toBeVisible()
    await expect(page.getByTestId('test-score')).toHaveText('5')
    await expect(page.getByTestId('test-time')).toHaveText('1:00')
  })

  test('een toets telt niet mee voor het aantal lessen per dag', async ({ page }) => {
    await page.goto(FIXTURE_URL)
    await page.getByRole('button', { name: 'Toets oefenen' }).click()
    await playQuiz(page)
    await page.getByRole('button', { name: 'Naar huis' }).click()
    await expect(page.getByRole('button', { name: 'Start je les' })).toBeVisible()
    await expect(page.getByTestId('home-streak')).toHaveText('1')
  })
})

test('tafel oefenen: eerst het rijtje op volgorde, dan door elkaar', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await page.getByRole('button', { name: 'Tafel van 7' }).click()

  for (let k = 1; k <= 10; k++) {
    const q = await currentQuestion(page)
    expect(q.key).toBe(`${k}x7`)
    await typeWithKeyboard(page, q.answer)
    const verder = page.getByRole('button', { name: 'Verder' })
    await verder.click()
    await expect(verder).toBeHidden()
  }
  await expect(page.getByTestId('count')).toHaveText('10/20')
  await playLessonAllCorrect(page)
  await expect(page.getByTestId('score')).toHaveText('20/20')
  await expect(page.getByRole('button', { name: 'Nog een rondje' })).toBeVisible()
})

test('het leerpad toont de eilanden uit het plan', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Leerpad' }).click()
  await expect(page.getByRole('heading', { name: 'Jouw leerpad' })).toBeVisible()
  for (const id of ['basis', 'omdraaien', 'nieuweTien', 'vleksommen', 'toetsklaar', 'deelsommen']) {
    await expect(page.getByTestId(`island-${id}`)).toBeVisible()
  }
  await expect(page.getByTestId('island-basis')).toHaveAttribute('data-status', 'current')
  await expect(page.getByTestId('island-deelsommen')).toHaveAttribute('data-status', 'off')
  await expect(page.getByTestId('island-nieuweTien-count')).toHaveText('0 van 16')
  await page.getByRole('button', { name: 'Start je les' }).click()
  await expect(page.getByTestId('question')).toBeVisible()
})

test('ouderoverzicht met raster, zwakste sommen en toetsresultaten', async ({ page }) => {
  await page.clock.install()
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Toets oefenen' }).click()
  // Klok stil tijdens de toets: elk goed antwoord telt als snel, ook op een trage testserver.
  await page.clock.pauseAt(Date.now() + 60_000)
  await playQuiz(page, (i) => i < 3)
  await page.clock.resume()
  await page.getByRole('button', { name: 'Naar huis' }).click()

  await setupCode(page, '2580')
  // 27 goed in de toets: die sommen waren aan de beurt en gaan van doos 3 naar 4, gekend.
  await expect(page.getByTestId('stat-known')).toHaveText('27/100')
  await expect(page.getByTestId('stat-newten')).toHaveText(/^\d+\/16$/)
  await expect(page.getByTestId('stat-days')).toHaveText('1')

  const grid = page.getByTestId('fact-grid')
  await expect(grid.getByRole('button')).toHaveCount(100)
  await grid.getByRole('button', { name: /^7 × 8:/ }).click()
  await expect(page.getByTestId('fact-detail')).toContainText(/7 × 8: doos \d, power \d+%, speed \d+%/)

  await expect(page.getByTestId('weakest').locator('li')).toHaveCount(10)
  await expect(page.getByTestId('weakest').locator('li').first()).toContainText('doos 0')

  await expect(page.getByTestId('chart-fixed')).toBeVisible()
  await expect(page.getByTestId('chart-fixed')).toContainText('27 van 30 goed')
})
