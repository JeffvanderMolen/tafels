import { expect, test } from '@playwright/test'
import { FIXTURE_URL, setupCode } from './helpers'

test('een rustdag houdt het vlammetje aan en staat in de week', async ({ page }) => {
  await page.goto(FIXTURE_URL)
  await setupCode(page, '2580')
  const rest = page.getByRole('group', { name: 'Rustdag' })
  await rest.getByRole('button', { name: 'Vandaag' }).click()
  await expect(rest.getByRole('button', { name: 'Vandaag' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Klaar' }).click()

  await expect(page.locator('[data-rest="true"]')).toHaveCount(1)
  await expect(page.getByLabel('Rustdag')).toBeVisible()

  // Uitzetten kan ook weer.
  await page.getByRole('button', { name: 'Voor ouders' }).click()
  for (const d of '2580') await page.getByRole('button', { name: `Cijfer ${d}` }).click()
  await page.getByRole('button', { name: 'Bevestig code' }).click()
  await page.getByRole('group', { name: 'Rustdag' }).getByRole('button', { name: 'Vandaag' }).click()
  await page.getByRole('button', { name: 'Klaar' }).click()
  await expect(page.locator('[data-rest="true"]')).toHaveCount(0)
})
