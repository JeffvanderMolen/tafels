import { defineConfig } from '@playwright/test'

const DEV_PORT = 5174
const PREVIEW_PORT = 4174
const IPAD_STAAND = { width: 820, height: 1180 }
const IPAD_LIGGEND = { width: 1180, height: 820 }

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // De runner van GitHub is trager. Een hele les plus PBKDF2 past daar niet in 30 seconden.
  timeout: process.env.CI ? 90_000 : 30_000,
  // Op GitHub mag een test één keer opnieuw: een echte fout faalt ook dan, een toevallige hapering niet.
  // Zo'n test staat in het verslag als flaky.
  retries: process.env.CI ? 1 : 0,
  // In CI ook als annotaties in de run, zodat fouten zonder inlog te lezen zijn.
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://localhost:${DEV_PORT}/tafels/`,
    browserName: 'webkit',
    hasTouch: true,
    // Een Nederlandse iPad. Een nieuwe installatie volgt de taal van het apparaat.
    locale: 'nl-NL',
  },
  projects: [
    { name: 'ipad-staand', testIgnore: /pwa\.spec/, use: { viewport: IPAD_STAAND } },
    { name: 'ipad-liggend', testIgnore: /pwa\.spec/, use: { viewport: IPAD_LIGGEND } },
    // De gebouwde app, met service worker, zoals hij op GitHub Pages komt.
    {
      name: 'pwa',
      testMatch: /pwa\.spec/,
      use: { viewport: IPAD_STAAND, baseURL: `http://localhost:${PREVIEW_PORT}/tafels/` },
    },
  ],
  webServer: [
    {
      command: `npm run dev -- --port ${DEV_PORT} --strictPort`,
      url: `http://localhost:${DEV_PORT}/tafels/`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npm run build && npx vite preview --port ${PREVIEW_PORT} --strictPort`,
      url: `http://localhost:${PREVIEW_PORT}/tafels/`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
