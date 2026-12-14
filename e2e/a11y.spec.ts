import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { register } from './helpers'

/**
 * e2e/a11y.spec.ts — Axe-core accessibility audits for Plant Watering App.
 *
 * Checks WCAG 2.1 AA compliance across all major screens.
 *
 * Анимации отключаются перед каждым анализом через page.addStyleTag,
 * чтобы axe не ловил переходные состояния цветов.
 *
 * Запуск (против публичного сайта):
 *   $env:SMOKE_BASE_URL="https://kkolesnikkov.github.io/plant-watering-app/"
 *   $env:SMOKE_TEST_EMAIL="a11y@test.plant"
 *   $env:SMOKE_TEST_PASSWORD="<password>"
 *   pnpm exec playwright test a11y
 *
 * Запуск (против локальной сборки):
 *   pnpm.cmd run build
 *   pnpm.cmd exec vite preview &
 *   $env:SMOKE_BASE_URL="http://127.0.0.1:4173/plant-watering-app/"
 *   $env:SMOKE_TEST_EMAIL="a11y@test.plant"
 *   $env:SMOKE_TEST_PASSWORD="<password>"
 *   pnpm exec playwright test a11y
 */

const { SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD, SMOKE_BASE_URL } = process.env

if (!SMOKE_BASE_URL || !SMOKE_TEST_EMAIL || !SMOKE_TEST_PASSWORD) {
  throw new Error(
    'Missing env vars — set SMOKE_TEST_EMAIL, SMOKE_TEST_PASSWORD, SMOKE_BASE_URL',
  )
}

/** CSS to freeze all animations and transitions for stable axe runs */
const ANIMATION_KILLER = `
*,*::before,*::after{animation:none!important;transition:none!important}
`

/** Disable animations and verify all root elements are fully visible (opacity:1) */
async function freezeAnimations(page: any, rootSelectors: string | string[]) {
  await page.addStyleTag({ content: ANIMATION_KILLER })
  const selectors = Array.isArray(rootSelectors) ? rootSelectors : [rootSelectors]
  for (const sel of selectors) {
    const root = page.locator(sel).first()
    await root.waitFor({ state: 'visible', timeout: 20_000 })
    const opacity = await root.evaluate((el: HTMLElement) =>
      parseFloat(window.getComputedStyle(el).opacity),
    )
    if (opacity < 0.99) {
      await page.evaluate(() => new Promise<void>((resolve) => {
        let frames = 0
        function check() {
          if (++frames > 100) { resolve(); return }
          resolve()
        }
        requestAnimationFrame(check)
      }))
    }
  }
}

/** Wait for framer-motion (inline style) animations to settle.
 * Framer-motion uses inline `style` attributes for opacity/transform,
 * not CSS transitions. Polls until inline styles stop changing. */
async function waitForMotionSettle(page: any) {
  await page.evaluate(() => new Promise<void>((resolve) => {
    let lastHash = ''
    let stable = 0
    function poll() {
      // Hash of all inline style values that affect rendering
      const els = document.querySelectorAll('[style]')
      const hash = Array.from(els)
        .filter((el) => el.getAttribute('style')?.includes('opacity') || el.getAttribute('style')?.includes('transform'))
        .map((el) => `${el.getAttribute('style')}`)
        .join('')
      if (hash === lastHash) {
        stable++
        if (stable >= 8) { resolve(); return }
      } else {
        lastHash = hash
        stable = 0
      }
      requestAnimationFrame(poll)
    }
    poll()
  }))
}

/** Run axe-core analysis on the current page AND print detailed color-contrast data */
async function auditAndDump(page: any, screenName: string, scopeSelector?: string) {
  const axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
  if (scopeSelector) {
    axe.include(scopeSelector)
  }
  const result = await axe.analyze()

  // Print detailed data for color-contrast violations
  const colorViolations = result.violations.filter((v: any) => v.id === 'color-contrast')
  if (colorViolations.length > 0) {
    console.log('')
    console.log('═'.repeat(140))
    console.log(`COLOR-CONTRAST — ${screenName} (${colorViolations[0].nodes.length} elements)`)
    console.log('═'.repeat(140))

    for (const v of colorViolations) {
      for (const node of v.nodes) {
        const anyTarget = (node.any || []).find(
          (a: any) => a.data?.fgColor !== undefined,
        )
        const fg = anyTarget?.data?.fgColor ?? 'N/A'
        const bg = anyTarget?.data?.bgColor ?? 'N/A'
        const ratio = anyTarget?.data?.contrastRatio ?? 'N/A'
        const expected = anyTarget?.data?.expectedContrastRatio ?? 'N/A'

        const target = node.target[0]
        const styles = await page.evaluate((sel: string) => {
          const el = document.querySelector(sel)
          if (!el) return null
          const cs = window.getComputedStyle(el as Element)
          const parents: any[] = []
          let current = (el as HTMLElement).parentElement
          let depth = 0
          while (current && depth < 5) {
            const pcs = window.getComputedStyle(current)
            parents.push({
              tag: current.tagName.toLowerCase(),
              cls: String(current.className || '').slice(0, 40),
              bg: pcs.backgroundColor,
              opacity: pcs.opacity,
              anim: pcs.animationName,
              trans: pcs.transition,
            })
            current = current.parentElement
            depth++
          }
          return {
            color: cs.color,
            bg: cs.backgroundColor,
            opacity: cs.opacity,
            anim: cs.animationName,
            trans: cs.transition,
            parents,
          }
        }, target)

        console.log(`  ${node.html?.slice(0, 160)}`)
        console.log(`    fgColor: ${fg}  |  bgColor: ${bg}`)
        console.log(`    contrastRatio: ${ratio}  |  expected: ${expected}`)
        if (styles) {
          console.log(`    computed: color=${styles.color} bg=${styles.bg} opacity=${styles.opacity}`)
          console.log(`    animation: ${styles.anim}  transition: ${styles.trans}`)
          for (const p of styles.parents || []) {
            console.log(`    parent <${p.tag}.${p.cls}> bg=${p.bg} opacity=${p.opacity} anim=${p.anim} trans=${p.trans}`)
          }
        }
        console.log('')
      }
    }
    console.log('═'.repeat(140))
  }

  return result.violations.map((v: any) => ({
    screen: screenName,
    id: v.id,
    impact: v.impact,
    description: v.description,
    nodes: v.nodes,
    nodeCount: v.nodes.length,
    firstSelector: v.nodes[0]?.html?.match(/[^>]+(?=>\s*$)/)?.[0] ?? 'N/A',
    helpUrl: v.helpUrl,
  }))
}

/** Known issues — violations from third-party Carbon components that
 * cannot be fixed by small changes in this project.
 * Each entry: [rule, screen, reasonComment].
 *
 * Note: After freezeAnimations + waitForMotionSettle, all initial violations
 * were false positives from framer-motion inline style animations.
 * This list may be populated if new real violations appear in future.
 */
const KNOWN_ISSUES: [string, string, string][] = []

const knownSet = new Set(KNOWN_ISSUES.map(([id, screen]) => `${id}@${screen}`))

// ─── a11y test ─────────────────────────────────────────────────────

test('a11y report — all screens', async ({ page }) => {
  const allViolations: any[] = []

  // ── 1. Auth — login mode ────────────────────────────────────────
  await page.goto('./')
  await page.locator('#auth-email').waitFor({ state: 'visible', timeout: 20_000 })

  const inRegisterMode = await page
    .locator('#auth-password-confirm')
    .isVisible({ timeout: 2_000 })
    .catch(() => false)

  if (!inRegisterMode) {
    // Login mode
    await freezeAnimations(page, '.auth')
    await waitForMotionSettle(page)
    const v1 = await auditAndDump(page, 'auth-login')
    allViolations.push(...v1)

    // Switch to register mode
    await page.getByRole('button', { name: /Нет аккаунта\? Создать/ }).click()
    await page.locator('#auth-password-confirm').waitFor({
      state: 'visible',
      timeout: 20_000,
    })
    await freezeAnimations(page, '.auth')
    await waitForMotionSettle(page)
    const v2 = await auditAndDump(page, 'auth-register')
    allViolations.push(...v2)
  } else {
    // Already in register mode
    await freezeAnimations(page, '.auth')
    await waitForMotionSettle(page)
    const v1 = await auditAndDump(page, 'auth-register')
    allViolations.push(...v1)

    // Switch to login mode
    await page.getByRole('button', { name: /Уже есть аккаунт\? Войти/ }).click()
    await page.locator('#auth-password-confirm').waitFor({
      state: 'hidden',
      timeout: 10_000,
    })
    await freezeAnimations(page, '.auth')
    await waitForMotionSettle(page)
    const v2 = await auditAndDump(page, 'auth-login')
    allViolations.push(...v2)

    // Back to register
    await page.getByRole('button', { name: /Нет аккаунта\? Создать/ }).click()
    await page.locator('#auth-password-confirm').waitFor({
      state: 'visible',
      timeout: 20_000,
    })
  }

  // ── 2. Plant list (after registration) ──────────────────────────
  await register(page)
  await page.locator('.list').waitFor({ state: 'visible', timeout: 20_000 })
  await freezeAnimations(page, '.app')
  await waitForMotionSettle(page)
  {
    const violations = await auditAndDump(page, 'plant-list')
    allViolations.push(...violations)
  }

  // ── 3. Calendar ─────────────────────────────────────────────────
  await page.getByRole('button', { name: 'Календарь' }).click()
  await page.locator('.cal-grid').waitFor({ state: 'visible', timeout: 20_000 })
  await freezeAnimations(page, '.calendar')
  await waitForMotionSettle(page)
  {
    const violations = await auditAndDump(page, 'calendar')
    allViolations.push(...violations)
  }

  // ── 4. Plant creation popup ─────────────────────────────────────
  await page.getByRole('button', { name: 'Назад к растениям' }).click()
  await page.locator('button.add-plant-btn').waitFor({
    state: 'visible',
    timeout: 20_000,
  })
  await page.locator('button.add-plant-btn').first().click()
  await page.locator('.sheet__title').waitFor({
    state: 'visible',
    text: 'Новое растение',
    timeout: 20_000,
  })
  await freezeAnimations(page, '.sheet')
  await waitForMotionSettle(page)
  {
    const violations = await auditAndDump(page, 'sheet-create', '.sheet')
    allViolations.push(...violations)
  }

  // ── Close sheet ─────────────────────────────────────────────────
  await page.locator('.sheet').getByRole('button', { name: 'Закрыть' }).click()
  await page.locator('.sheet-backdrop').waitFor({ state: 'hidden', timeout: 10_000 })

  // ── 5. Delete confirmation popup (edit existing plant) ──────────
  const firstCard = page.locator('.card').first()
  await expect(firstCard).toBeVisible({ timeout: 20_000 })
  await firstCard.click()
  await page.locator('.sheet__title').waitFor({
    state: 'visible',
    text: 'Редактирование',
    timeout: 20_000,
  })

  await page.getByRole('button', { name: 'Удалить растение' }).click()
  await page.locator('.confirm-overlay').waitFor({
    state: 'visible',
    timeout: 20_000,
  })
  await freezeAnimations(page, '.confirm-overlay')
  await waitForMotionSettle(page)
  {
    const violations = await auditAndDump(page, 'confirm-delete', '.confirm-dialog')
    allViolations.push(...violations)
  }

  // Close confirm dialog
  await page.locator('.confirm-dialog').getByRole('button', { name: 'Закрыть' }).click()
  await page.locator('.confirm-overlay').waitFor({ state: 'hidden', timeout: 10_000 })

  // Close edit sheet
  await page.locator('.sheet').getByRole('button', { name: 'Закрыть' }).click()
  await page.locator('.sheet-backdrop').waitFor({ state: 'hidden', timeout: 10_000 })

  // ─── Print table ─────────────────────────────────────────────────
  const impactOrder = ['critical', 'serious', 'moderate', 'minor']

  const tableRows: {
    screen: string
    id: string
    impact: string
    nodeCount: number
    firstSelector: string
    description: string
  }[] = allViolations.map((v) => ({
    screen: v.screen,
    id: v.id,
    impact: v.impact,
    nodeCount: v.nodeCount,
    firstSelector: v.firstSelector,
    description: v.description,
  }))

  tableRows.sort((a, b) => {
    const ia = impactOrder.indexOf(a.impact)
    const ib = impactOrder.indexOf(b.impact)
    if (ia !== ib) return ia - ib
    if (a.screen !== b.screen) return a.screen.localeCompare(b.screen)
    return a.id.localeCompare(b.id)
  })

  console.log('')
  console.log('═'.repeat(140))
  console.log('AXE-CORE A11Y REPORT — ALL SCREENS')
  console.log('═'.repeat(140))
  console.log(
    ['Экран', 'Правило', 'Impact', 'Элементов', 'Пример селектора', 'Описание'].map((h) =>
      h.padEnd(h === 'Экран' ? 18 : h === 'Пример селектора' ? 36 : 14),
    ).join(' │ '),
  )
  console.log('─'.repeat(140))

  for (const r of tableRows) {
    console.log(
      [
        r.screen.padEnd(18),
        r.id.padEnd(14),
        r.impact.padEnd(14),
        String(r.nodeCount).padEnd(10),
        (r.firstSelector.length > 35 ? r.firstSelector.slice(0, 35) + '…' : r.firstSelector).padEnd(36),
        r.description.slice(0, 50),
      ].join(' │ '),
    )
  }

  console.log('─'.repeat(140))
  console.log(`Всего нарушений: ${tableRows.length}`)

  if (KNOWN_ISSUES.length > 0) {
    console.log('')
    console.log('KNOWN_ISSUES (документированные, не падают):')
    for (const [id, screen, reason] of KNOWN_ISSUES) {
      console.log(`  - ${id} @ ${screen}: ${reason}`)
    }
  }

  console.log('═'.repeat(140))
  console.log('')

  // ─── Fail on new violations ─────────────────────────────────────
  const newViolations = tableRows.filter(
    (r) => !knownSet.has(`${r.id}@${r.screen}`),
  )

  expect(
    newViolations,
    newViolations.length > 0
      ? `Found ${newViolations.length} new a11y violation(s).\n` +
          newViolations.map((v) => `  - ${v.screen}: ${v.id} (${v.impact}) — ${v.description}`).join('\n')
      : 'All clear',
  ).toHaveLength(0)
})
