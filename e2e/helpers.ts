import { expect, type Page } from '@playwright/test'

/**
 * e2e/helpers.ts: общий хелпер регистрации для smoke- и a11y-тестов.
 *
 * Работает независимо от того, в каком режиме стартует форма
 * (на чистом браузере это регистрация, после выхода это вход).
 *
 * Значения SMOKE_TEST_* нигде не печатаются.
 */

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing env var: ${name}`)
  return value
}

export async function register(page: Page, email?: string, password?: string) {
  // Проверка переменных до начала работы: понятная ошибка вместо падения на page.fill
  const testEmail = email ?? requireEnv('SMOKE_TEST_EMAIL')
  const testPassword = password ?? requireEnv('SMOKE_TEST_PASSWORD')

  await page.goto('./')
  await expect(page.locator('#auth-email')).toBeVisible({ timeout: 20_000 })

  // isVisible() не ждёт, поэтому используем waitFor с таймаутом
  const confirm = page.locator('#auth-password-confirm')
  const inRegisterMode = await confirm
    .waitFor({ state: 'visible', timeout: 2_000 })
    .then(() => true, () => false)

  if (!inRegisterMode) {
    await page.getByRole('button', { name: /Нет аккаунта\? Создать/ }).click()
    await expect(confirm).toBeVisible({ timeout: 20_000 })
  }

  await page.fill('#auth-email', testEmail)
  await page.fill('#auth-password', testPassword)
  await page.fill('#auth-password-confirm', testPassword)

  await page.getByRole('button', { name: 'Создать аккаунт' }).click()

  // Приложение готово, когда видна кнопка «Добавить растение»
  await expect(page.locator('button.add-plant-btn')).toBeVisible({ timeout: 20_000 })
}