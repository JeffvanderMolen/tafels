import { expect, type Page } from '@playwright/test'

export const FIXTURE_URL = './?fixture=alles-aan-de-beurt'

/** Lees de som van het scherm en reken het goede antwoord uit. */
export async function currentQuestion(page: Page) {
  const q = page.getByTestId('question')
  const a = Number(await q.getAttribute('data-a'))
  const b = Number(await q.getAttribute('data-b'))
  const form = await q.getAttribute('data-form')
  const answer = form === 'mul' ? a * b : form === 'gapRight' ? b : a
  return { key: `${a}x${b}`, a, b, form, answer }
}

export async function typeWithPad(page: Page, value: number) {
  for (const digit of String(value)) {
    await page.getByRole('button', { name: digit, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Controleer' }).click()
}

export async function typeWithKeyboard(page: Page, value: number) {
  await page.keyboard.type(String(value))
  await page.keyboard.press('Enter')
}

/** Speel een hele les uit met alleen goede antwoorden. */
export async function playLessonAllCorrect(page: Page) {
  const naarHuis = page.getByRole('button', { name: 'Naar huis' })
  // Eerst wachten tot de les echt begonnen is. Het kiesscherm van tafel oefenen
  // heeft ook een knop Naar huis, en op een trage machine staat dat nog even in beeld.
  await expect(page.getByTestId('question')).toBeVisible()
  for (let i = 0; i < 40; i++) {
    await expect(page.getByTestId('question').or(naarHuis)).toBeVisible()
    if (await naarHuis.isVisible()) return
    const q = await currentQuestion(page)
    await typeWithKeyboard(page, q.answer)
    const verder = page.getByRole('button', { name: 'Verder' })
    await verder.click()
    // Wacht tot de volgende som of het klaar-scherm echt staat. Anders kan
    // op een trage machine de oude som nog zichtbaar zijn als de les al klaar is.
    await expect(verder).toBeHidden()
  }
  throw new Error('De les hield niet op')
}

/**
 * Speel een toets of instaptoets uit: elke som meteen de volgende, zonder feedback.
 * `wrong(i)` bepaalt welke antwoorden fout zijn. Stopt als de vragen op zijn.
 */
export async function playQuiz(page: Page, wrong: (i: number) => boolean = () => false, max = 60) {
  const question = page.getByTestId('question')
  // De toets start pas als de sessie is opgeslagen. Wacht op de eerste som.
  await expect(question).toBeVisible()
  for (let i = 0; i < max; i++) {
    if (!(await question.isVisible())) return i
    const index = await question.getAttribute('data-index')
    const q = await currentQuestion(page)
    await typeWithKeyboard(page, q.answer + (wrong(i) ? 1 : 0))
    // Wacht tot de volgende som of het einde echt in beeld is.
    await expect(page.locator(`[data-testid="question"][data-index="${index}"]`)).toHaveCount(0)
  }
  return max
}

/** Voer een oudercode in op het cijferscherm van het ouderdeel. */
export async function enterCode(page: Page, code: string) {
  for (const digit of code) {
    await page.getByRole('button', { name: `Cijfer ${digit}`, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Bevestig code' }).click()
}

/** Stel de oudercode voor het eerst in. Geeft de herstelcode terug. */
export async function setupCode(page: Page, code: string): Promise<string> {
  await page.getByRole('button', { name: 'Voor ouders' }).click()
  await expect(page.getByText('Kies een oudercode')).toBeVisible()
  await enterCode(page, code)
  await expect(page.getByText('Voer de code nog een keer in')).toBeVisible()
  await enterCode(page, code)
  const recovery = (await page.getByTestId('recovery-code').textContent())!.trim()
  await page.getByRole('button', { name: 'Ik heb hem bewaard' }).click()
  await expect(page.getByRole('heading', { name: 'Ouderdeel' })).toBeVisible()
  return recovery
}
