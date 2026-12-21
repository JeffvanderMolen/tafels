import { defineConfig } from '@playwright/test'

const PORT = 5174

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'webkit',
    hasTouch: true,
  },
  projects: [
    { name: 'ipad-staand', use: { viewport: { width: 820, height: 1180 } } },
    { name: 'ipad-liggend', use: { viewport: { width: 1180, height: 820 } } },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
})
