import { expect, test } from '@playwright/test'
import { playLessonAllCorrect } from './helpers'

test('wie een hele tafel kent, krijgt een badge die blijft', async ({ page }) => {
  await page.goto('./?fixture=bijna-badge')
  await expect(page.getByText('Ken je een hele tafel? Dan krijg je een badge.')).toBeVisible()

  // Tafel van 1 oefenen: 1 × 1 was de laatste som die nog niet gekend was.
  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await page.getByRole('button', { name: 'Tafel van 1', exact: true }).click()
  await playLessonAllCorrect(page)
  await expect(page.getByTestId('new-badges')).toContainText('Nieuwe badge!')
  await expect(page.getByTestId('new-badges')).toContainText('Je kent de hele tafel van 1!')

  await page.getByRole('button', { name: 'Naar huis' }).click()
  await expect(page.getByTestId('badges').getByRole('img', { name: 'Badge tafel van 1' })).toBeVisible()

  // Na herladen staat de badge er nog, en hij komt niet nog een keer als nieuw.
  await page.reload()
  await expect(page.getByTestId('badges').getByRole('img')).toHaveCount(1)
  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await page.getByRole('button', { name: 'Tafel van 1', exact: true }).click()
  await playLessonAllCorrect(page)
  await expect(page.getByTestId('new-badges')).toHaveCount(0)
})
