import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  testMatch: 'measure-layout.spec.ts',
  timeout: 60_000,
  retries: 0,
  fullyParallel: false,
  forbidOnly: false,
  workers: 1,
  reporter: 'list',
  use: {
    actionTimeout: 8_000,
    navigationTimeout: 15_000,
  },
})
