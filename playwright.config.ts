import { defineConfig } from '@playwright/test'

/**
 * Playwright config — smoke tests run against the public GitHub Pages URL.
 *
 * No webServer, no setup project. Each test registers a fresh account
 * via local auth (localStorage PBKDF2) on the live deployment.
 *
 * Required env vars:
 *   SMOKE_BASE_URL       — e.g. https://kkolesnikkov.github.io/plant-watering-app/
 *   SMOKE_TEST_EMAIL     — email for test account
 *   SMOKE_TEST_PASSWORD  — password for test account
 */

export default defineConfig({
  testDir: './e2e',
  testMatch: 'smoke.spec.ts',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  use: {
    baseURL: process.env.SMOKE_BASE_URL || '',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 8_000,
    navigationTimeout: 15_000,
  },
})
