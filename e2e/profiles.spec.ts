import { expect, test } from '@playwright/test'
import { playLessonAllCorrect, setupCode, enterCode, FIXTURE_URL } from './helpers'

test('een tweede profiel heeft eigen voortgang en kan weer weg', async ({ page }) => {
  // Eerste profiel met voortgang uit de fixture, en één les gedaan.
  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Start je les' }).click()
  await playLessonAllCorrect(page)
  await page.getByRole('button', { name: 'Naar huis' }).click()
  await expect(page.getByRole('button', { name: 'Wissel van profiel' })).toHaveCount(0)

  await page.goto('./')
  await setupCode(page, '2580')
  await page.getByLabel('Nieuw profiel').fill('Sam')
  await page.getByRole('button', { name: 'Profiel toevoegen' }).click()
  await expect(page.getByTestId('profiles').locator('li')).toHaveCount(2)
  await page.getByRole('button', { name: 'Kies Sam' }).click()
  await expect(page.getByTestId('parent-profile')).toHaveText('Profiel: Sam')
  await expect(page.getByTestId('stat-known')).toContainText('0/')
  await page.getByRole('button', { name: 'Klaar' }).click()

  // Het nieuwe profiel begint met de instaptoets en heeft geen vlammetje.
  await expect(page.getByRole('heading', { name: 'Hoi Sam!' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start de instaptoets' })).toBeVisible()
  await expect(page.getByTestId('home-streak')).toHaveText('0')

  // Terugwisselen via het startscherm.
  await page.getByRole('button', { name: 'Wissel van profiel' }).click()
  await page.getByRole('button', { name: 'Profiel 1' }).click()
  await expect(page.getByRole('heading', { name: 'Hoi!' })).toBeVisible()
  await expect(page.getByTestId('home-streak')).toHaveText('1')

  // Na herladen blijft het gekozen profiel actief.
  await page.reload()
  await expect(page.getByTestId('home-streak')).toHaveText('1')

  // Verwijderen vraagt eerst om bevestiging.
  await page.getByRole('button', { name: 'Voor ouders' }).click()
  await enterCode(page, '2580')
  await page.getByRole('button', { name: 'Verwijder' }).click()
  await page.getByRole('button', { name: 'Toch niet' }).click()
  await expect(page.getByTestId('profiles').locator('li')).toHaveCount(2)
  await page.getByRole('button', { name: 'Verwijder' }).click()
  await page.getByRole('button', { name: 'Ja, verwijder Sam' }).click()
  await expect(page.getByTestId('profiles').locator('li')).toHaveCount(1)
  await page.getByRole('button', { name: 'Klaar' }).click()
  await expect(page.getByRole('button', { name: 'Wissel van profiel' })).toHaveCount(0)
})
