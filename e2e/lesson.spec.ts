import { expect, test } from '@playwright/test'
import { FIXTURE_URL, currentQuestion, playLessonAllCorrect, typeWithKeyboard, typeWithPad } from './helpers'

test('een les van 15 sommen met één fout antwoord loopt goed af', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Start je les' }).click()
  await expect(page.getByTestId('count')).toHaveText('0/15')

  // Geen zichtbare klok in de dagelijkse les.
  await expect(page.getByText(/\d+:\d\d/)).toHaveCount(0)

  // Eerste som fout.
  const wrong = await currentQuestion(page)
  await typeWithPad(page, wrong.answer + 1)
  const status = page.getByRole('status')
  await expect(status).toContainText('Bijna!')
  await expect(status).toContainText(`Het antwoord is ${wrong.answer}.`)
  await page.getByRole('button', { name: 'Verder' }).click()
  await expect(page.getByRole('button', { name: 'Verder' })).toBeHidden()

  let questionsAfterWrong = 0
  let sawRetry = false
  const naarHuis = page.getByRole('button', { name: 'Naar huis' })
  for (let i = 0; i < 30; i++) {
    await expect(page.getByTestId('question').or(naarHuis)).toBeVisible()
    if (await naarHuis.isVisible()) break
    const q = await currentQuestion(page)
    if (q.key === wrong.key) {
      sawRetry = true
      // Komt terug na twee of drie andere sommen.
      expect([2, 3]).toContain(questionsAfterWrong)
      await expect(page.getByText('Nog een keer!')).toBeVisible()
    }
    questionsAfterWrong++
    if (i % 2 === 0) await typeWithPad(page, q.answer)
    else await typeWithKeyboard(page, q.answer)
    await expect(page.getByRole('status')).not.toContainText('Bijna!')
    const verder = page.getByRole('button', { name: 'Verder' })
    if (i % 2 === 0) await verder.click()
    else await page.keyboard.press('Enter')
    // Wacht tot de volgende som of het klaar-scherm echt staat.
    await expect(verder).toBeHidden()
  }

  expect(sawRetry).toBe(true)
  await expect(naarHuis).toBeVisible()
  await expect(page.getByTestId('score')).toHaveText('14/15')
  // 14 sterren voor in één keer goed, plus 3 voor de eerste les van de dag.
  await expect(page.getByTestId('stars')).toHaveText('+17')
  await expect(page.getByTestId('streak')).toHaveText('🔥 1')
  await expect(page.getByTestId('missed')).toContainText(`${wrong.a} × ${wrong.b} = ${wrong.a * wrong.b}`)

  await naarHuis.click()
  await expect(page.getByTestId('home-streak')).toHaveText('1')
  await expect(page.getByTestId('home-stars')).toHaveText('17')
  await expect(page.locator('[data-done="true"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Nog een rondje' })).toBeVisible()
})

test('na herladen is de voortgang er nog', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Start je les' }).click()
  await playLessonAllCorrect(page)
  await page.getByRole('button', { name: 'Naar huis' }).click()
  await expect(page.getByTestId('home-stars')).toHaveText('18')

  await page.reload()
  await expect(page.getByTestId('home-stars')).toHaveText('18')
  await expect(page.getByTestId('home-streak')).toHaveText('1')
  await expect(page.locator('[data-done="true"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Nog een rondje' })).toBeVisible()
})

test('knoppen voor het kind zijn minimaal 64 pixels hoog', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  const start = page.getByRole('button', { name: 'Start je les' })
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(64)
  await start.click()
  for (const name of ['1', '0', 'Wissen', 'Controleer', 'Stoppen']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox()
    expect(box!.height, name).toBeGreaterThanOrEqual(64)
  }
})

test('stoppen brengt je terug naar huis zonder les te tellen', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Start je les' }).click()
  await page.getByRole('button', { name: 'Stoppen' }).click()
  await expect(page.getByRole('button', { name: 'Start je les' })).toBeVisible()
  await expect(page.getByTestId('home-streak')).toHaveText('0')
})
