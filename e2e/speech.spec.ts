import { expect, test } from '@playwright/test'
import { FIXTURE_URL, currentQuestion, setupCode } from './helpers'

test('met voorlezen aan wordt elke som voorgelezen met een stem op het apparaat', async ({ page }) => {
  // Nep-spraak: een lokale Nederlandse stem en een netwerkstem. Bewaar wat er gezegd wordt.
  await page.addInitScript(() => {
    const spoken: { text: string; voice: string }[] = []
    ;(window as unknown as { __spoken: typeof spoken }).__spoken = spoken
    const voices = [
      { name: 'Online', lang: 'nl-NL', localService: false, default: false, voiceURI: 'online' },
      { name: 'Lokaal', lang: 'nl-NL', localService: true, default: false, voiceURI: 'lokaal' },
    ]
    class Utterance {
      text: string
      voice: { name: string } | null = null
      lang = ''
      rate = 1
      constructor(text: string) {
        this.text = text
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true })
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => voices,
        cancel: () => {},
        speak: (u: Utterance) => spoken.push({ text: u.text, voice: u.voice?.name ?? '' }),
        addEventListener: () => {},
      },
    })
  })
  const spoken = () => page.evaluate(() => (window as unknown as { __spoken: { text: string; voice: string }[] }).__spoken)

  await page.goto(FIXTURE_URL)
  await page.getByRole('button', { name: 'Start je les' }).click()
  await expect(page.getByRole('button', { name: 'Lees de som voor' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Stoppen' }).click()
  expect(await spoken()).toEqual([])

  await setupCode(page, '2580')
  await page.getByRole('group', { name: 'Som voorlezen' }).getByRole('button', { name: 'Aan' }).click()
  await page.getByRole('button', { name: 'Klaar' }).click()

  await page.getByRole('button', { name: 'Start je les' }).click()
  const q = await currentQuestion(page)
  const text = q.form === 'mul' ? `${q.a} keer ${q.b}` : null
  await expect.poll(async () => (await spoken()).length).toBe(1)
  const [first] = await spoken()
  expect(first.voice).toBe('Lokaal')
  if (text) expect(first.text).toBe(text)

  await page.getByRole('button', { name: 'Lees de som voor' }).click()
  await expect.poll(async () => (await spoken()).length).toBe(2)
})
