import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

// The navbar marks the section in view while the mouse wheel moves down the page, and marks nothing at the top.
const current = (page: import('@playwright/test').Page) =>
  page.locator('.nav a[aria-current]').evaluateAll((els) => els.map((el) => el.getAttribute('href')).join(','))

test.describe('navbar marks the section in view', () => {
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ] as const) {
    test(`wheel down marks each section at ${width}x${height}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'mouse wheel input is desktop only; the 390 case runs on desktop-chrome')
      await page.setViewportSize({ width, height })
      await gotoHome(page)
      await page.mouse.move(width / 2, height / 2)
      expect(await current(page)).toBe('')

      const seen: string[] = []
      for (let step = 0; step < 200; step++) {
        const now = await current(page)
        if (now && seen.at(-1) !== now) seen.push(now)
        const bottom = await page.evaluate(
          () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2,
        )
        if (bottom) break
        await page.mouse.wheel(0, 100)
        await page.waitForTimeout(60)
      }

      expect(seen).toEqual(['#services', '#why', '#contact'])
    })
  }

  test('a click marks its section and the mark follows the scroll back up', async ({ page, isMobile }) => {
    test.skip(isMobile, 'desktop assertion of the mark after a click')
    await page.setViewportSize({ width: 1280, height: 800 })
    await gotoHome(page)
    await page.locator('.nav a[href="#services"]').click()
    await expect.poll(() => current(page)).toBe('#services')
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(() => current(page)).toBe('')
  })
})
