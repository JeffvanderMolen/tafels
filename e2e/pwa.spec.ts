import { expect, test, type Page } from '@playwright/test'
import { playQuiz } from './helpers'

const ORIGIN = 'http://localhost:4174'

/** Wacht tot de service worker alles in de cache heeft en actief is. */
async function waitForServiceWorker(page: Page) {
  await expect
    .poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? 'geen'), {
      timeout: 15_000,
    })
    .toBe('activated')
}

test('manifest in het Nederlands, standalone en met iconen', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  const manifest = await (await request.get(new URL(href!, page.url()).toString())).json()
  expect(manifest).toMatchObject({
    name: 'Tafelheld',
    lang: 'nl',
    display: 'standalone',
    start_url: '/tafels/',
    scope: '/tafels/',
  })
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
  for (const icon of manifest.icons) {
    const res = await request.get(new URL(icon.src, new URL(href!, page.url())).toString())
    expect(res.status(), icon.src).toBe(200)
    expect(res.headers()['content-type']).toContain('image/png')
  }
  const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  expect((await request.get(new URL(touch!, page.url()).toString())).status()).toBe(200)
})

test('zoekmachines worden gevraagd de app niet op te nemen', async ({ page, request }) => {
  await page.goto('./')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  const robots = await (await request.get('robots.txt')).text()
  expect(robots).toContain('User-agent: *')
  expect(robots).toContain('Disallow: /')
})

test('maakt na het laden geen enkele verbinding naar buiten', async ({ page }) => {
  const outside: string[] = []
  page.on('request', (req) => {
    const url = req.url()
    if (!url.startsWith(ORIGIN) && !url.startsWith('data:') && !url.startsWith('blob:')) outside.push(url)
  })
  await page.goto('./')
  await waitForServiceWorker(page)
  await page.getByRole('button', { name: 'Start de instaptoets' }).click()
  await playQuiz(page)
  await page.getByRole('button', { name: 'Naar huis' }).click()
  await page.getByRole('button', { name: 'Voor ouders' }).click()
  await expect(page.getByText('Kies een oudercode')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: /Nog een rondje|Start je les/ })).toBeVisible()
  expect(outside).toEqual([])
})

test('werkt volledig offline na de eerste keer openen', async ({ page, context }) => {
  await page.goto('./')
  await waitForServiceWorker(page)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Hoi!' })).toBeVisible()
  // Het lettertype komt ook uit de cache.
  await expect.poll(() => page.evaluate(() => document.fonts.check('600 20px Fredoka'))).toBe(true)
  await page.getByRole('button', { name: 'Start de instaptoets' }).click()
  await playQuiz(page)
  await page.getByRole('button', { name: 'Naar huis' }).click()
  await expect(page.getByTestId('home-stars')).not.toHaveText('0')
  await page.getByRole('button', { name: 'Start je les' }).click()
  await expect(page.getByTestId('question')).toBeVisible()
  await context.setOffline(false)
})
