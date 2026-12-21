/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Nep-IndexedDB voor de opslagtests. Moet geladen zijn voordat Dexie start.
    setupFiles: ['fake-indexeddb/auto'],
  },
})
