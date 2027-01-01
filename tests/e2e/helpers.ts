import { type Page, expect } from '@playwright/test'

// The home page: the hero is the h1, the chapters are the ids of SECTION_IDS in src/lib/constants.ts.
// The hero title is measured with its webfont: until Anton loads, the wider fallback face can overhang the viewport
// for a moment (display swap), so the helper waits for the fonts to settle before any test measures the layout.
export async function gotoHome(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1').first()).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded')
  await page.evaluate(() => document.fonts.ready)
}

/** Phones keep the links behind the menu button. */
export async function openMenu(page: Page) {
  const menu = page.locator('button.menu')
  if (await menu.isVisible()) await menu.click()
}

export const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** The yacht on the screen: its place in the page (1% of the page width) and heading in radians, 0 = down the page. */
export const yacht = () => {
  const m = new DOMMatrix(getComputedStyle(document.querySelector('.boat')!).transform)
  const boat = document.querySelector('.boat')!.getBoundingClientRect()
  const unit = document.documentElement.clientWidth / 100
  return {
    x: (boat.x + boat.width / 2) / unit,
    y: (boat.y + boat.height / 2 + scrollY) / unit,
    heading: Math.atan2(m.b, m.a),
    seen: Number(getComputedStyle(document.querySelector('.boat')!).opacity),
  }
}

/** A machine that draws few pictures a second, as the CI runner does: what only shows there must show here too. */
export async function slowMachine(page: Page) {
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (draw) => frame(() => setTimeout(() => frame(draw), 80))
  })
}
