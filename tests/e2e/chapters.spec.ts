import { expect, test } from '@playwright/test'

import { SECTION_IDS } from '../../src/lib/constants'
import { gotoHome } from './helpers'

const current = (page: import('@playwright/test').Page) =>
  page.locator('.nav a[aria-current]').evaluateAll((els) => els.map((el) => el.getAttribute('href')).join(','))

for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const) {
  test(`scrolling down marks every chapter in order at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    expect(await current(page)).toBe('')
    const seen: string[] = []
    for (let step = 0; step < 200; step++) {
      const now = await current(page)
      if (now && seen.at(-1) !== now) seen.push(now)
      const bottom = await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
      if (bottom) break
      await page.evaluate(() => scrollBy(0, 100))
      await page.waitForTimeout(40)
    }
    expect(seen).toEqual(SECTION_IDS.map((id) => `#${id}`))
  })
}

test('a click on each chapter brings its words into view and marks it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await gotoHome(page)
  for (const id of SECTION_IDS) {
    await page.locator(`.nav a[href="#${id}"]`).click()
    await expect.poll(() => current(page)).toBe(`#${id}`)
    await expect(page.locator(`#${id} h2`)).toBeInViewport({ ratio: 1 })
  }
  await page.locator('a.logo').click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5)
  await expect.poll(() => current(page)).toBe('')
})

test('a link with a chapter in it opens at that chapter', async ({ page }) => {
  await page.goto('/#why')
  await expect(page.locator('#why h2')).toBeInViewport()
})
