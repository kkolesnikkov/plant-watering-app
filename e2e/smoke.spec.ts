import { test, expect } from '@playwright/test'

/**
 * e2e/smoke.spec.ts — Smoke-тесты Plant Watering App.
 *
 * Запуск:
 *   $env:SMOKE_BASE_URL="https://kkolesnikkov.github.io/plant-watering-app/"
 *   $env:SMOKE_TEST_EMAIL="smoke@test.plant"
 *   $env:SMOKE_TEST_PASSWORD="<your-password>"
 *   pnpm exec playwright test --headed
 */

const { SMOKE_TEST_EMAIL: email, SMOKE_TEST_PASSWORD: password, SMOKE_BASE_URL } = process.env

if (!email || !password || !SMOKE_BASE_URL) {
  throw new Error('Missing SMOKE_* env vars — set SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD, SMOKE_BASE_URL')
}

// ─── helpers ───────────────────────────────────────────────────────

/**
 * Register a new account and wait for "Добавить растение" (add-plant FAB) to appear.
 *
 * Mode-agnostic: works regardless of whether the auth form starts
 * in login or register mode (on prod it starts in register mode).
 *
 * Carbon TextInput/PasswordInput use explicit `id` on the underlying <input>.
 * We target those ids directly (stable, never change).
 */
async function register(page: any) {
  // 1. Navigate and wait for the email field
  await page.goto('./')
  await expect(page.locator('#auth-email')).toBeVisible({ timeout: 20_000 })

  // 2. If #auth-password-confirm is not visible → switch to register mode
  //    isVisible() is synchronous, so we use waitFor({ state: 'visible' }) to actually wait.
  const confirm = page.locator('#auth-password-confirm')
  const inRegisterMode = await confirm.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false)
  if (!inRegisterMode) {
    await page.getByRole('button', { name: /Нет аккаунта\? Создать/ }).click()
    await expect(confirm).toBeVisible({ timeout: 20_000 })
  }

  // 3. Fill the three registration fields
  await page.fill('#auth-email', email)
  await page.fill('#auth-password', password)
  await page.fill('#auth-password-confirm', password)

  // 4. Click the registration submit button
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()

  // 5. Wait for "Добавить растение" FAB (indicates the app is ready)
  await expect(page.locator('button.add-plant-btn')).toBeVisible({ timeout: 20_000 })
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

test.describe('Smoke — account isolation (account A / account B)', () => {
  test('account A sees seed data, account B sees empty list', async ({ page }) => {
    const timestamp = Date.now()
    const emailB = `b-${timestamp}@example.test`

    // ── Account A: register and verify seed data ──
    await page.goto('./')
    await expect(page.locator('#auth-email')).toBeVisible({ timeout: 20_000 })

    // Fill account A credentials
    await page.fill('#auth-email', email)
    await page.fill('#auth-password', password)
    await page.fill('#auth-password-confirm', password)
    await page.getByRole('button', { name: 'Создать аккаунт' }).click()
    await expect(page.locator('button.add-plant-btn')).toBeVisible({ timeout: 20_000 })

    // Verify seed plants visible
    await expect(page.locator('.app__header .app__title')).toContainText('График полива')
    const seedCardsA = page.locator('.card')
    await expect(seedCardsA).toHaveCount(4)

    // ── Logout ──
    await page.getByRole('button', { name: 'Выйти' }).click()
    await expect(page.locator('.auth')).toBeVisible({ timeout: 10_000 })

    // ── Account B: register and verify empty list ──
    // Ensure we're in register mode
    const confirmB = page.locator('#auth-password-confirm')
    const inRegB = await confirmB.isVisible({ timeout: 2_000 }).catch(() => false)
    if (!inRegB) {
      await page.getByRole('button', { name: /Нет аккаунта\? Создать/ }).click()
      await expect(confirmB).toBeVisible({ timeout: 20_000 })
    }

    await page.fill('#auth-email', emailB)
    await page.fill('#auth-password', password)
    await page.fill('#auth-password-confirm', password)
    await page.getByRole('button', { name: 'Создать аккаунт' }).click()
    await expect(page.locator('button.add-plant-btn')).toBeVisible({ timeout: 20_000 })

    // Account B should see 0 plants (no seed data for new accounts)
    const seedCardsB = page.locator('.card')
    await expect(seedCardsB).toHaveCount(0)
  })
})
