import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4175/gate-da-compass/',
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command: 'npm run preview -- --base=/gate-da-compass/ --host=127.0.0.1 --port=4175 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4175/gate-da-compass/',
  },
})
