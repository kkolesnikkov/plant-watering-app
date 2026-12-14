/**
 * Measure font-sizes of ALL input fields for iOS zoom defect analysis.
 * Run with: pnpm exec playwright test --config=playwright.inputsize.config.ts
 */
import { test } from '@playwright/test'

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:5173'

async function goToAuth(page: any) {
  await page.goto(BASE_URL)
  await page.locator('#auth-email').waitFor({ timeout: 10000 })
}

async function registerAndOpenSheet(page: any, email: string) {
  await goToAuth(page)
  await page.locator('#auth-email').fill(email)
  await page.locator('#auth-password').fill('Password123!')
  await page.locator('#auth-password-confirm').fill('Password123!')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()
  await page.locator('.list').waitFor({ timeout: 10000, state: 'visible' })
  await page.locator('button.add-plant-btn').first().click()
  await page.locator('.sheet__title').waitFor({ text: 'Новое растение', timeout: 10000 })
}

async function dumpAllInputs(page: any, title: string) {
  const results = await page.evaluate((t) => {
    const els = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input:not([type="hidden"]):not([type="file"]), textarea, select')
    const r: Record<string, any> = {}
    els.forEach((el) => {
      const key = el.id
        ? `${el.tagName.toLowerCase()}#${el.id}`
        : el.type
          ? `${el.tagName.toLowerCase()}[type=${el.type}]`
          : `${el.tagName.toLowerCase()}[index=${Array.from(els).indexOf(el)}]`
      const cs = window.getComputedStyle(el as HTMLElement)
      r[key] = {
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        isBelow16: parseInt(cs.fontSize) < 16,
      }
    })

    const fp = document.querySelector('.flatpickr-input .cds--date-picker__input') as HTMLElement
    if (fp) {
      const cs = window.getComputedStyle(fp)
      r['flatpickr .cds--date-picker__input'] = {
        fontSize: cs.fontSize, lineHeight: cs.lineHeight,
        isBelow16: parseInt(cs.fontSize) < 16,
      }
    }

    return { title: t, results: r }
  }, title)

  console.log(`\n${'='.repeat(70)}`)
  console.log(results.title)
  console.log('='.repeat(70))
  for (const [k, v] of Object.entries(results.results)) {
    const marker = (v as any).isBelow16 ? ' ⚠️ <16px' : ' ✅'
    console.log(`  ${k}: font-size ${(v as any).fontSize}, line-height ${(v as any).lineHeight}${marker}`)
  }
  const below = Object.values(results.results).filter((v: any) => v.isBelow16).length
  console.log(`\n  Total: ${Object.keys(results.results).length} fields, ${below} with font-size < 16px`)
  console.log()

  return results.results
}

test('measure all input font-sizes — auth screen (390px)', async ({ page }) => {
  await goToAuth(page)
  await dumpAllInputs(page, 'Auth screen font-sizes (390px)')
})

test('measure all input font-sizes — plant sheet (390px)', async ({ page }) => {
  await registerAndOpenSheet(page, 'measure-sheet@test.plant')
  await dumpAllInputs(page, 'Plant sheet font-sizes (390px)')
})
