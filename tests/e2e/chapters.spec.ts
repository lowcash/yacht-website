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
    // a slow machine draws few pictures a second, and every step waits for one
    test.setTimeout(120_000)
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    expect(await current(page)).toBe('')
    const seen: string[] = []
    for (let step = 0; step < 200; step++) {
      const now = await current(page)
      if (now && seen.at(-1) !== now) seen.push(now)
      const bottom = await page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 2)
      if (bottom) break
      // the mark follows the scroll event, which comes with the next picture: wait for it, not for a fixed time
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            scrollBy(0, 100)
            requestAnimationFrame(() => requestAnimationFrame(() => done()))
          }),
      )
    }
    expect(seen).toEqual(SECTION_IDS.map((id) => `#${id}`))
  })
}

test('a click on each chapter brings its words into view and marks it', async ({ page }) => {
  // six smooth voyages over software-drawn water: slow on a busy or weak machine
  test.setTimeout(120_000)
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

// the short last chapter is marked as soon as its words are in the window, not only once the page is at its end
for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const) {
  test(`the last chapter is marked as soon as its top is in the window at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    const contact = await page.evaluate(() => {
      const el = document.getElementById('contact')!
      return el.getBoundingClientRect().top + scrollY
    })
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    // the top of the chapter just inside the lower part of the window, where the mark moves to it
    const at = Math.min(max, Math.round(contact - height * 0.62 + 30))
    expect(at).toBeLessThan(max)
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), at)
    await expect.poll(() => current(page)).toBe('#contact')
  })
}
