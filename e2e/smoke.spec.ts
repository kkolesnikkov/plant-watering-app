import { test, expect } from '@playwright/test'

/**
 * e2e/smoke.spec.ts — Smoke-тесты Plant Watering App.
 *
 * Запуск:
 *   $env:SMOKE_BASE_URL="https://kkolesnikkov.github.io/plant-watering-app/"
 *   $env:SMOKE_TEST_EMAIL="smoke@test.plant"
 *   $env:SMOKE_TEST_PASSWORD="testpassword123"
 *   pnpm exec playwright test --headed
 */

const { SMOKE_TEST_EMAIL: email, SMOKE_TEST_PASSWORD: password, SMOKE_BASE_URL } = process.env

if (!email || !password || !SMOKE_BASE_URL) {
  throw new Error('Missing SMOKE_* env vars — set SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD, SMOKE_BASE_URL')
}

// ─── helpers ───────────────────────────────────────────────────────

/**
 * Register a new account and wait for the main app to load.
 *
 * Carbon TextInput/PasswordInput use explicit `id` on the underlying <input>.
 * We target those ids directly (stable, never change).
 */
async function register(page: any) {
  // 1. Switch to register mode (starts in login mode by default)
  await page.getByRole('button', { name: 'Нет аккаунта? Создать' }).click()
  // 2. Fill email
  await page.fill('#auth-email', email)
  // 3. Fill password
  await page.fill('#auth-password', password)
  // 4. Fill confirm password (appears after switching to register mode)
  await page.fill('#auth-password-confirm', password)
  // 5. Click register button
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  // 6. Wait for auth screen to disappear (PBKDF2 takes ~1-2s)
  await expect(page.locator('main.auth')).toBeHidden({ timeout: 30_000 })
  // 7. Wait for main app header
  await expect(page.locator('.app__header .app__title')).toBeVisible({ timeout: 10_000 })
}

// ─── tests ─────────────────────────────────────────────────────────

test.describe('Smoke — registration & plant list', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./')
    await register(page)
  })

  test('shows plant list with seed data', async ({ page }) => {
    // Should see the app header
    await expect(page.locator('.app__header .app__title')).toContainText('График полива')

    // Should see the list container
    await expect(page.locator('.list')).toBeVisible()

    // First-time app should show 4 seed plants
    const cards = page.locator('.card')
    await expect(cards).toHaveCount(4)

    // Should see the "add plant" FAB
    await expect(page.locator('button.add-plant-btn')).toBeVisible()
  })
})

test.describe('Smoke — add plant', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./')
    await register(page)
  })

  test('adds a new plant and sees it in the list', async ({ page }) => {
    const plantName = `Smoke Plant — ${Date.now()}`

    // Open the add plant sheet
    await page.locator('button.add-plant-btn').first().click()
    await expect(page.locator('.sheet-backdrop')).toBeVisible({ timeout: 10_000 })

    // Verify sheet title
    await expect(page.locator('.sheet__title')).toContainText('Новое растение')

    // Select an emoji as placeholder photo
    await page.locator('button.emoji-pick').first().click()

    // Fill plant name
    await page.locator('.plant-autocomplete__input').fill(plantName)

    // Submit the form
    await page.getByRole('button', { name: 'Сохранить' }).click()

    // Wait for sheet to close
    await expect(page.locator('.sheet-backdrop')).toBeHidden({ timeout: 10_000 })

    // Verify plant card is visible
    const card = page.locator('.card').filter({
      has: page.locator('.card__name', { hasText: plantName }),
    })
    await expect(card).toBeVisible()

    // Card should have a water button
    await expect(card.locator('button.card__water')).toBeVisible()
  })
})

test.describe('Smoke — water plant', () => {
  test('waters a plant and verifies the status updates', async ({ page }) => {
    const plantName = `Water Plant — ${Date.now()}`

    // Register first
    await page.goto('./')
    await register(page)

    // Add a fresh plant to water
    await page.locator('button.add-plant-btn').first().click()
    await expect(page.locator('.sheet-backdrop')).toBeVisible({ timeout: 10_000 })
    await page.locator('button.emoji-pick').first().click()
    await page.locator('.plant-autocomplete__input').fill(plantName)
    await page.getByRole('button', { name: 'Сохранить' }).click()
    await expect(page.locator('.sheet-backdrop')).toBeHidden({ timeout: 10_000 })

    // Find the plant card
    const escaped = plantName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const card = page.locator('.card').filter({
      has: page.locator('.card__name', { hasText: new RegExp(escaped) }),
    })
    await expect(card).toBeVisible()

    // Click the water button
    const waterBtn = card.locator('button.card__water').first()
    await waterBtn.click()

    // After watering, the card should still be visible (status changed to "upcoming")
    await expect(card).toBeVisible()

    // The card class should now include card--upcoming
    await expect(card).toHaveClass(/card--upcoming/)
  })
})
