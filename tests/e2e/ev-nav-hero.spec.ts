import { expect, test, type Page } from '@playwright/test'

import { gotoHome } from './helpers'

type Box = { x: number; y: number; width: number; height: number; right: number; bottom: number }

const WIDTHS: [number, number][] = [
  [320, 640],
  [360, 740],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1280, 800],
  [1440, 900],
  [844, 390],
]

async function boxOf(page: Page, selector: string): Promise<Box> {
  const box = await page.locator(selector).first().boundingBox()
  if (!box) throw new Error(`no box for ${selector}`)
  return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

async function bar(page: Page) {
  return page.locator('.bar').evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      background: style.backgroundColor,
      transition: style.transitionProperty,
      paddingLeft: parseFloat(style.paddingLeft),
      paddingRight: parseFloat(style.paddingRight),
    }
  })
}

test.describe('navbar becomes solid after a small scroll', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await gotoHome(page)
  })

  test('transparent at scrollY 0', async ({ page }) => {
    const state = await bar(page)
    expect(state.background).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
  })

  test('solid navy after scrolling more than 8px, with a transition', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 9))
    await expect.poll(async () => (await bar(page)).background).toBe('rgb(15, 43, 73)')
    const state = await bar(page)
    expect(state.transition).toContain('background-color')
  })

  test('back to transparent at the top', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 400))
    await expect.poll(async () => (await bar(page)).background).toBe('rgb(15, 43, 73)')
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(async () => (await bar(page)).background).toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
  })
})

for (const [width, height] of WIDTHS) {
  test.describe(`navbar and hero at ${width}x${height}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height })
      await gotoHome(page)
    })

    test('logo and links keep 16px from the edges and never touch', async ({ page }) => {
      const state = await bar(page)
      expect(state.paddingLeft).toBeGreaterThanOrEqual(16)
      expect(state.paddingRight).toBeGreaterThanOrEqual(16)

      const logo = await boxOf(page, '.logo')
      const nav = await boxOf(page, '.nav')
      expect(logo.x).toBeGreaterThanOrEqual(16)
      expect(width - nav.right).toBeGreaterThanOrEqual(16)
      expect(nav.x).toBeGreaterThanOrEqual(logo.right + 8)

      const links = await page.locator('.nav a').evaluateAll((els) =>
        els
          .filter((el) => getComputedStyle(el).display !== 'none')
          .map((el) => {
            const r = el.getBoundingClientRect()
            return { x: r.x, right: r.right }
          }),
      )
      for (let i = 1; i < links.length; i++) {
        expect(links[i].x - links[i - 1].right).toBeGreaterThanOrEqual(8)
      }

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })

    test('hero is about 85% of the viewport so the next section peeks in', async ({ page }) => {
      const hero = await boxOf(page, '.hero')
      expect(hero.height).toBeLessThanOrEqual(height * 0.85 + 2)
      expect(hero.height).toBeGreaterThanOrEqual(height * 0.8 - 2)
      const services = await boxOf(page, '#services')
      expect(services.y).toBeLessThan(height)
    })

    test('hero title, button and film control sit fully inside the viewport and below the navbar', async ({
      page,
    }) => {
      const barHeight = (await boxOf(page, '.bar')).height
      for (const selector of ['.hero h1', '.hero .btn', '.hero .film']) {
        const box = await boxOf(page, selector)
        expect(box.y, `${selector} top`).toBeGreaterThanOrEqual(barHeight)
        expect(box.x, `${selector} left`).toBeGreaterThanOrEqual(0)
        expect(box.right, `${selector} right`).toBeLessThanOrEqual(width)
        expect(box.bottom, `${selector} bottom`).toBeLessThanOrEqual(height)
      }
    })
  })
}
