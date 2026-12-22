import { expect, test } from '@playwright/test'
import { playLessonAllCorrect } from './helpers'

test('wie een hele tafel kent, krijgt een badge die blijft', async ({ page }) => {
  await page.goto('./?fixture=bijna-badge')
  await expect(page.getByText('Ken je een hele tafel? Dan krijg je een badge.')).toBeVisible()

  // De tafel van 1 is gekend. Na de eerstvolgende les komt de badge.
  await page.getByRole('button', { name: 'Tafel oefenen' }).click()
  await page.getByRole('button', { name: 'Tafel van 1', exact: true }).click()
  await playLessonAllCorrect(page)
  // Bij een fout: laat zien wat er is opgeslagen, zodat de oorzaak in het verslag staat.
  const state = async () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve) => {
        const req = indexedDB.open('tafelheld')
        req.onsuccess = () => resolve(req.result)
      })
      const all = <T,>(store: string) =>
        new Promise<T[]>((resolve) => {
          const req = db.transaction(store).objectStore(store).getAll()
          req.onsuccess = () => resolve(req.result as T[])
        })
      const progress = await all<{ factKey: string; form: string; box: number }>('factProgress')
      const notKnown = progress
        .filter((p) => p.form === 'mul' && /^mul:(1x\d+|\d+x1)$/.test(p.factKey) && p.box < 4)
        .map((p) => `${p.factKey}=${p.box}`)
      const badges = (await all<{ code: string }>('achievements')).map((a) => a.code)
      const score = document.querySelector('[data-testid="score"]')?.textContent
      return `score ${score}; niet gekend ${notKnown.join(',') || 'geen'}; badges ${badges.join(',') || 'geen'}; sommen ${progress.length}`
    })
  if ((await page.getByTestId('new-badges').count()) === 0) {
    await page.waitForTimeout(1000)
    expect(await page.getByTestId('new-badges').count(), await state()).toBe(1)
  }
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
