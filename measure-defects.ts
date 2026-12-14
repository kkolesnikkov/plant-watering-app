/**
 * Measure flatpickr calendar layout and input font-sizes for defect analysis.
 * Run with: npx playwright test measure-defects.ts (or use it as a script)
 * This script dumps "before" data for both defects.
 */
import { chromium } from 'playwright'
import path from 'path'

async function main() {
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  })
  const page = await context.newPage()

  // Navigate to the app (dev server)
  await page.goto('http://127.0.0.1:5173/')

  // Register first so we can see the plant sheet
  const emailInput = page.locator('#auth-email')
  await emailInput.waitFor({ timeout: 10000 })
  await emailInput.fill('measure@test.plant')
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

  // Wait a moment for flatpickr to fully render
  await page.waitForTimeout(500)

  // ── Measure flatpickr layout ──────────────────────────────────────
  const flatpickrMetrics = await page.evaluate(() => {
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
        width: rect.width,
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

    // Measure first and last weekday
    const weekdays = document.querySelectorAll('.flatpickr-weekday')
    if (weekdays.length >= 7) {
      const first = weekdays[0] as HTMLElement
      const last = weekdays[6] as HTMLElement
      const fc = window.getComputedStyle(first)
      const lc = window.getComputedStyle(last)
      const fr = first.getBoundingClientRect()
      const lr = last.getBoundingClientRect()
      results['.flatpickr-weekday (first)'] = {
        width: fr.width,
        centerX: fr.left + fr.width / 2,
        display: fc.display,
        'justify-content': fc.justifyContent,
        padding: fc.padding,
        margin: fc.margin,
        textAlign: fc.textAlign,
      }
      results['.flatpickr-weekday (last)'] = {
        width: lr.width,
        centerX: lr.left + lr.width / 2,
        display: lc.display,
        'justify-content': lc.justifyContent,
        padding: lc.padding,
        margin: lc.margin,
        textAlign: lc.textAlign,
      }
    }

    // Measure days container and day cells of first week
    const daysContainer = document.querySelector('.flatpickr-days') as HTMLElement
    if (daysContainer) {
      const dc = window.getComputedStyle(daysContainer)
      const dr = daysContainer.getBoundingClientRect()
      results['.flatpickr-days'] = {
        width: dr.width,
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
        width: dr.width,
        display: dc.display,
        'justify-content': dc.justifyContent,
        padding: dc.padding,
        margin: dc.margin,
      }
    }

    // Measure first and seventh day of first week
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
        width: fdr.width,
        centerX: fdr.left + fdr.width / 2,
        display: fdc.display,
        'justify-content': fdc.justifyContent,
        padding: fdc.padding,
        margin: fdc.margin,
        textAlign: fdc.textAlign,
        fontSize: fdc.fontSize,
      }
      results['.flatpickr-day (seventh, W1)'] = {
        width: sdr.width,
        centerX: sdr.left + sdr.width / 2,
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

  console.log('\n═══════════════════════════════════════════════════════════════')
  console.log('BEFORE FIX — Defect 1: flatpickr calendar layout (mobile 390px)')
  console.log('═══════════════════════════════════════════════════════════════')
  for (const [key, val] of Object.entries(flatpickrMetrics)) {
    console.log(`\n${key}:`)
    for (const [k, v] of Object.entries(val)) {
      console.log(`  ${k}: ${JSON.stringify(v)}`)
    }
  }

  // ── Measure input font-sizes ──────────────────────────────────────
  const inputMetrics = await page.evaluate(() => {
    const selectors = [
      '#auth-email',
      '#auth-password > input',
      '#auth-password-confirm > input',
      '.cds--password-input__input',
      '.cds--number input',
      '.cds--date-picker__input',
      '.cds--text-area textarea',
      'textarea',
    ]
    const results: Record<string, any> = {}
    for (const sel of selectors) {
      const el = document.querySelector(sel) as HTMLElement | null
      if (!el) {
        results[sel] = 'NOT FOUND'
        continue
      }
      const cs = window.getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      results[sel] = {
        fontSize: cs.fontSize,
        lineHeight: cs.lineHeight,
        height: rect.height,
        width: rect.width,
        boxSizing: cs.boxSizing,
        fontFamily: cs.fontFamily,
      }
    }
    return results
  })

  console.log('\n═══════════════════════════════════════════════════════════════')
  console.log('BEFORE FIX — Defect 2: Input font-sizes (mobile 390px)')
  console.log('═══════════════════════════════════════════════════════════════')
  for (const [key, val] of Object.entries(inputMetrics)) {
    console.log(`\n${key}:`)
    if (typeof val === 'string') {
      console.log(`  ${val}`)
    } else {
      for (const [k, v] of Object.entries(val)) {
        console.log(`  ${k}: ${JSON.stringify(v)}`)
      }
    }
  }

  // ── Check for scale/zoom restrictions ────────────────────────────
  const viewportInfo = await page.evaluate(() => {
    const meta = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null
    return meta ? meta.content : 'NOT FOUND'
  })
  console.log(`\nViewport meta: ${viewportInfo}`)

  // Close calendar and sheet
  await page.locator('.sheet-backdrop').click({ position: { x: 0, y: 0 } })
  await browser.close()

  // Now test at 360px and 430px
  for (const vw of [360, 430]) {
    console.log(`\n\n═══════════════════════════════════════════════════════════════`)
    console.log(`Testing flatpickr at width=${vw}`)
    console.log('═══════════════════════════════════════════════════════════════')

    const ctx = await browser.newContext({
      viewport: { width: vw, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
    })
    const pg = await ctx.newPage()
    await pg.goto('http://127.0.0.1:5173/')

    await pg.locator('#auth-email').waitFor({ timeout: 10000 })
    await pg.locator('#auth-email').fill(`measure2@test.plant`)
    await pg.locator('#auth-password').fill('Password123!')
    await pg.locator('#auth-password-confirm').fill('Password123!')
    await pg.getByRole('button', { name: 'Создать аккаунт' }).click()
    await pg.locator('.list').waitFor({ timeout: 10000, state: 'visible' })
    await pg.locator('button.add-plant-btn').first().click()
    await pg.locator('.sheet__title').waitFor({ text: 'Новое растение', timeout: 10000 })
    await pg.locator('#plant-last-watered').click()
    await pg.locator('.flatpickr-calendar').waitFor({ state: 'visible', timeout: 5000 })
    await pg.waitForTimeout(500)

    const metrics = await pg.evaluate(() => {
      const weekdayFirst = document.querySelector('.flatpickr-weekday') as HTMLElement
      const weekdayLast = document.querySelectorAll('.flatpickr-weekday')[6] as HTMLElement
      const dayFirst = document.querySelectorAll('.flatpickr-day')[0] as HTMLElement
      const dayLast = document.querySelectorAll('.flatpickr-day')[6] as HTMLElement
      const cal = document.querySelector('.flatpickr-calendar') as HTMLElement
      const days = document.querySelector('.flatpickr-days') as HTMLElement
      return {
        calendarWidth: cal ? cal.getBoundingClientRect().width : 'N/A',
        daysWidth: days ? days.getBoundingClientRect().width : 'N/A',
        weekdayFirstCenterX: weekdayFirst ? weekdayFirst.getBoundingClientRect().left + weekdayFirst.getBoundingClientRect().width / 2 : 'N/A',
        weekdayLastCenterX: weekdayLast ? weekdayLast.getBoundingClientRect().left + weekdayLast.getBoundingClientRect().width / 2 : 'N/A',
        dayFirstCenterX: dayFirst ? dayFirst.getBoundingClientRect().left + dayFirst.getBoundingClientRect().width / 2 : 'N/A',
        dayLastCenterX: dayLast ? dayLast.getBoundingClientRect().left + dayLast.getBoundingClientRect().width / 2 : 'N/A',
      }
    })

    for (const [k, v] of Object.entries(metrics)) {
      console.log(`  ${k}: ${JSON.stringify(v)}`)
    }

    await pg.locator('.sheet-backdrop').click({ position: { x: 0, y: 0 } })
    await ctx.close()
  }

  await browser.close()
}

main().catch((err) => {
  console.error('ERROR:', err)
  process.exit(1)
})
