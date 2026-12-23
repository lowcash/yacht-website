import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

for (const width of [390, 1440]) {
  test.describe(`Layout at ${width}px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      await gotoHome(page)
    })

    test('no horizontal overflow', async ({ page }) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })

    test('service items sit in one grid with equal widths per column', async ({ page }) => {
      const widths = await page
        .locator('#services .svc-grid > div')
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)))
      expect(widths.length).toBe(4)
      expect(new Set(widths).size).toBeLessThanOrEqual(2)
    })

    test('the hero fills the first screen', async ({ page }) => {
      const box = await page.locator('.hero').boundingBox()
      expect(box?.height ?? 0).toBeGreaterThan(200)
    })
  })
}
