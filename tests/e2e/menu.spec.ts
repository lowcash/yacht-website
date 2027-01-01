import { type Page, expect, test } from '@playwright/test'

import { gotoHome, openMenu } from './helpers'

// The chapter in view has the full colour and a thin line as wide as its word; the others are quieter. Nothing moves.
const marks = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.nav > a:not(.btn)')].map((a) => {
      const s = getComputedStyle(a)
      return {
        current: a.hasAttribute('aria-current'),
        color: s.color,
        line: s.textDecorationColor,
        moving: s.transitionProperty,
        seconds: s.transitionDuration,
      }
    }),
  )

for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const)
  test(`the chapter in view is the only one with a line at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    await openMenu(page)
    await page.locator('.nav a[href="#why"]').click()
    await openMenu(page)
    await expect
      .poll(async () => (await marks(page)).filter((m) => !m.line.endsWith(', 0)') && m.line !== 'transparent').length)
      .toBe(1)
    const all = await marks(page)
    const current = all.find((m) => m.current)!
    const other = all.find((m) => !m.current)!
    expect(current.color).not.toBe(other.color)
    expect(current.moving).not.toContain('transform')
  })

test('reduced motion: the mark appears without a transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await gotoHome(page)
  for (const m of await marks(page)) expect(m.seconds).toMatch(/^0s/)
})
