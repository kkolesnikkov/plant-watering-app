/**
 * Measure flatpickr calendar layout for defect analysis.
 * Run with: pnpm exec playwright test measure-flatpickr.spec.ts --config=playwright.measure.config.ts
 * In CI it runs against the deployed SMOKE_BASE_URL.
 */
import { test, expect } from '@playwright/test'

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:5173'
import { chromium } from 'playwright'

async function measureAtWidth(page: any, vw: number, email: string) {
  // Navigate to the app
  await page.setViewportSize({ width: vw, height: 844 })
  await page.goto(BASE_URL)

  // Register first so we can see the plant sheet
  await page.locator('#auth-email').waitFor({ timeout: 10000 })
  await page.locator('#auth-email').fill(email)
  await page.locator('#auth-password').fill('Password123!')
  await page.locator('#auth-password-confirm').fill('Password123!')
  await page.getByRole('button', { name: 'Создать аккаунт' }).click()

  // Wait for list to appear
  await page.locator('.list').waitFor({ timeout: 10000, state: 'visible' })

  // Open the plant sheet
  await page.locator('button.add-plant-btn').first().click()
  await page.locator('.sheet__title').waitFor({ text: 'Новое растение', timeout: 10000 })

  // Open the flatpickr calendar by clicking the date input
  await page.locator('#plant-last-watered').click()
  await page.locator('.flatpickr-calendar').waitFor({ state: 'visible', timeout: 5000 })

  // Wait for flatpickr to fully render
  await page.waitForTimeout(500)
}

async function dumpDayContainerStyles(page: any) {
  return page.evaluate(() => {
    const dayContainer = document.querySelector('.dayContainer') as HTMLElement
    if (!dayContainer) return 'NOT FOUND'
    const cs = window.getComputedStyle(dayContainer)
    return {
      display: cs.display,
      flexDirection: cs.flexDirection,
      justifyContent: cs.justifyContent,
      flexWrap: cs.flexWrap,
      width: cs.width,
      height: cs.height,
      minWidth: cs.minWidth,
      maxWidth: cs.maxWidth,
      padding: cs.padding,
      margin: cs.margin,
      gap: cs.gap,
      'column-gap': cs.columnGap,
      'row-gap': cs.rowGap,
    }
  })
}

async function dumpDayStyles(page: any) {
  return page.evaluate(() => {
    const days = document.querySelectorAll('.flatpickr-day')
    const firstWeek: Record<string, any> = {}
    for (let i = 0; i < 7; i++) {
      const d = days[i] as HTMLElement
      const cs = window.getComputedStyle(d)
      firstWeek[`day_${i}`] = {
        width: d.getBoundingClientRect().width,
        flexBasis: cs.flexBasis,
        flexGrow: cs.flexGrow,
        flexShrink: cs.flexShrink,
        display: cs.display,
        marginLeft: cs.marginLeft,
        marginRight: cs.marginRight,
        paddingLeft: cs.paddingLeft,
        paddingRight: cs.paddingRight,
        fontSize: cs.fontSize,
      }
    }
    return firstWeek
  })
}

test('measure flatpickr calendar layout before fix', async ({ page }) => {
  await measureAtWidth(page, 390, 'measure@test.plant')

  const dayContainerStyles = await dumpDayContainerStyles(page)
  console.log('\n=== .dayContainer computed styles ===')
  for (const [k, v] of Object.entries(dayContainerStyles as Record<string, unknown>))
    console.log(`  ${k}: ${JSON.stringify(v)}`)

  const dayStyles = await dumpDayStyles(page)
  console.log('\n=== .flatpickr-day (first 7) computed styles ===')
  for (const [k, v] of Object.entries(dayStyles as Record<string, unknown>))
    console.log(`  ${k}: ${JSON.stringify(v)}`)

  // Measure flatpickr layout
  const metrics = await page.evaluate(() => {
    const items = [
      '.flatpickr-calendar',
      '.flatpickr-innerContainer',
      '.flatpickr-rContainer',
      '.flatpickr-weekdays',
      '.flatpickr-weekdaycontainer',
    ]
    const results: Record<string, any> = {}
    for (const sel of items) {
      const el = document.querySelector(sel) as HTMLElement
      if (!el) continue
      const cs = window.getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      results[sel] = {
        width: Math.round(rect.width),
        display: cs.display,
        'justify-content': cs.justifyContent,
        padding: cs.padding,
        margin: cs.margin,
        transform: cs.transform,
        'box-sizing': cs.boxSizing,
        'min-width': cs.minWidth,
        'max-width': cs.maxWidth,
      }
    }

    const weekdays = document.querySelectorAll('.flatpickr-weekday')
    if (weekdays.length >= 7) {
      const first = weekdays[0] as HTMLElement
      const last = weekdays[6] as HTMLElement
      const fc = window.getComputedStyle(first)
      const lc = window.getComputedStyle(last)
      const fr = first.getBoundingClientRect()
      const lr = last.getBoundingClientRect()
      results['.flatpickr-weekday (first)'] = {
        width: Math.round(fr.width),
        centerX: Math.round(fr.left + fr.width / 2),
        display: fc.display,
        'justify-content': fc.justifyContent,
        padding: fc.padding,
        margin: fc.margin,
        textAlign: fc.textAlign,
      }
      results['.flatpickr-weekday (last)'] = {
        width: Math.round(lr.width),
        centerX: Math.round(lr.left + lr.width / 2),
        display: lc.display,
        'justify-content': lc.justifyContent,
        padding: lc.padding,
        margin: lc.margin,
        textAlign: lc.textAlign,
      }
    }

    const daysContainer = document.querySelector('.flatpickr-days') as HTMLElement
    if (daysContainer) {
      const dc = window.getComputedStyle(daysContainer)
      const dr = daysContainer.getBoundingClientRect()
      results['.flatpickr-days'] = {
        width: Math.round(dr.width),
        display: dc.display,
        'justify-content': dc.justifyContent,
        padding: dc.padding,
        margin: dc.margin,
        'box-sizing': dc.boxSizing,
      }
    }

    const dayContainer = document.querySelector('.dayContainer') as HTMLElement
    if (dayContainer) {
      const dc = window.getComputedStyle(dayContainer)
      const dr = dayContainer.getBoundingClientRect()
      results['.dayContainer'] = {
        width: Math.round(dr.width),
        display: dc.display,
        'justify-content': dc.justifyContent,
        padding: dc.padding,
        margin: dc.margin,
      }
    }

    const days = document.querySelectorAll('.flatpickr-day')
    const firstWeekDays = Array.from(days).slice(0, 7)
    if (firstWeekDays.length >= 7) {
      const fd = firstWeekDays[0] as HTMLElement
      const sd = firstWeekDays[6] as HTMLElement
      const fdc = window.getComputedStyle(fd)
      const sdc = window.getComputedStyle(sd)
      const fdr = fd.getBoundingClientRect()
      const sdr = sd.getBoundingClientRect()
      results['.flatpickr-day (first, W1)'] = {
        width: Math.round(fdr.width),
        centerX: Math.round(fdr.left + fdr.width / 2),
        display: fdc.display,
        'justify-content': fdc.justifyContent,
        padding: fdc.padding,
        margin: fdc.margin,
        textAlign: fdc.textAlign,
        fontSize: fdc.fontSize,
      }
      results['.flatpickr-day (seventh, W1)'] = {
        width: Math.round(sdr.width),
        centerX: Math.round(sdr.left + sdr.width / 2),
        display: sdc.display,
        'justify-content': sdc.justifyContent,
        padding: sdc.padding,
        margin: sdc.margin,
        textAlign: sdc.textAlign,
        fontSize: sdc.fontSize,
      }
    }

    return results
  })

  console.log('\n=== BEFORE FIX — flatpickr calendar layout (mobile 390px) ===')
  for (const [key, val] of Object.entries(metrics)) {
    console.log(`\n${key}:`)
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      console.log(`  ${k}: ${JSON.stringify(v)}`)
    }
  }

  // Check alignment: center of weekday vs center of corresponding day
  const alignment = await page.evaluate(() => {
    const weekdays = document.querySelectorAll('.flatpickr-weekday')
    const days = document.querySelectorAll('.flatpickr-day')
    const result: Record<string, number> = {}
    if (weekdays.length >= 7 && days.length >= 7) {
      for (let i = 0; i < 7; i++) {
        const wc = weekdays[i]!.getBoundingClientRect()
        const dc = days[i]!.getBoundingClientRect()
        const wCenter = wc.left + wc.width / 2
        const dCenter = dc.left + dc.width / 2
        result[`weekday_${i}_vs_day_${i}_offset`] = Math.round((wCenter - dCenter) * 100) / 100
      }
    }
    return result
  })

  console.log('\n=== WEEKDAY vs DAY alignment offsets (px) ===')
  for (const [key, val] of Object.entries(alignment)) {
    console.log(`  ${key}: ${val}px`)
  }

  // Take screenshot
  await page.screenshot({ path: 'test-results/flatpickr-before.png', fullPage: false })
  console.log('\nScreenshot saved: test-results/flatpickr-before.png')

  expect(metrics['.flatpickr-calendar']).toBeDefined()

  // Regression assertion: weekday-to-day alignment must be within 2px
  for (const [key, val] of Object.entries(alignment as Record<string, number>)) {
    expect(Math.abs(val), `${key} exceeds 2px tolerance`).toBeLessThanOrEqual(2)
  }

  // Take screenshot after
  await page.screenshot({ path: 'test-results/flatpickr-after.png', fullPage: false })
  console.log('Screenshot saved: test-results/flatpickr-after.png')
})

test('measure flatpickr at 360px', async ({ page }) => {
  await measureAtWidth(page, 360, 'measure360@test.plant')
  const alignment = await page.evaluate(() => {
    const weekdays = document.querySelectorAll('.flatpickr-weekday')
    const days = document.querySelectorAll('.flatpickr-day')
    const result: Record<string, number> = {}
    if (weekdays.length >= 7 && days.length >= 7) {
      for (let i = 0; i < 7; i++) {
        const wc = weekdays[i]!.getBoundingClientRect()
        const dc = days[i]!.getBoundingClientRect()
        const wCenter = wc.left + wc.width / 2
        const dCenter = dc.left + dc.width / 2
        result[`weekday_${i}_vs_day_${i}_offset`] = Math.round((wCenter - dCenter) * 100) / 100
      }
    }
    return result
  })
  console.log('\n=== 360px offsets ===')
  for (const [k, v] of Object.entries(alignment)) console.log(`  ${k}: ${v}px`)
  for (const v of Object.values(alignment))
    expect(Math.abs(v), `360px: weekday alignment exceeds 2px`).toBeLessThanOrEqual(2)
})

test('measure flatpickr at 430px', async ({ page }) => {
  await measureAtWidth(page, 430, 'measure430@test.plant')
  const alignment = await page.evaluate(() => {
    const weekdays = document.querySelectorAll('.flatpickr-weekday')
    const days = document.querySelectorAll('.flatpickr-day')
    const result: Record<string, number> = {}
    if (weekdays.length >= 7 && days.length >= 7) {
      for (let i = 0; i < 7; i++) {
        const wc = weekdays[i]!.getBoundingClientRect()
        const dc = days[i]!.getBoundingClientRect()
        const wCenter = wc.left + wc.width / 2
        const dCenter = dc.left + dc.width / 2
        result[`weekday_${i}_vs_day_${i}_offset`] = Math.round((wCenter - dCenter) * 100) / 100
      }
    }
    return result
  })
  console.log('\n=== 430px offsets ===')
  for (const [k, v] of Object.entries(alignment)) console.log(`  ${k}: ${v}px`)
  for (const v of Object.values(alignment))
    expect(Math.abs(v), `430px: weekday alignment exceeds 2px`).toBeLessThanOrEqual(2)
})
