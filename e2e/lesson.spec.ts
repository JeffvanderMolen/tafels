import { expect, test, type Page } from '@playwright/test'

/** Lees de som van het scherm en reken het goede antwoord uit. */
async function currentQuestion(page: Page) {
  const q = page.getByTestId('question')
  const a = Number(await q.getAttribute('data-a'))
  const b = Number(await q.getAttribute('data-b'))
  const form = await q.getAttribute('data-form')
  const answer = form === 'mul' ? a * b : form === 'gapRight' ? b : a
  return { key: `${a}x${b}`, a, b, form, answer }
}

async function typeWithPad(page: Page, value: number) {
  for (const digit of String(value)) {
    await page.getByRole('button', { name: digit, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Controleer' }).click()
}

async function typeWithKeyboard(page: Page, value: number) {
  await page.keyboard.type(String(value))
  await page.keyboard.press('Enter')
}

test('een les van 15 sommen met één fout antwoord loopt goed af', async ({ page }) => {
  await page.goto('/?fixture=alles-aan-de-beurt')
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
    if (i % 2 === 0) await page.getByRole('button', { name: 'Verder' }).click()
    else await page.keyboard.press('Enter')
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

test('knoppen voor het kind zijn minimaal 64 pixels hoog', async ({ page }) => {
  await page.goto('/?fixture=alles-aan-de-beurt')
  const start = page.getByRole('button', { name: 'Start je les' })
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(64)
  await start.click()
  for (const name of ['1', '0', 'Wissen', 'Controleer', 'Stoppen']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox()
    expect(box!.height, name).toBeGreaterThanOrEqual(64)
  }
})

test('stoppen brengt je terug naar huis zonder les te tellen', async ({ page }) => {
  await page.goto('/?fixture=alles-aan-de-beurt')
  await page.getByRole('button', { name: 'Start je les' }).click()
  await page.getByRole('button', { name: 'Stoppen' }).click()
  await expect(page.getByRole('button', { name: 'Start je les' })).toBeVisible()
  await expect(page.getByTestId('home-streak')).toHaveText('0')
})
