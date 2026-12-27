import { expect, test } from '@playwright/test'

import { gotoHome, openMenu, sidewaysScroll } from './helpers'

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

for (const [width, height] of WIDTHS) {
  test.describe(`layout at ${width}x${height}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height })
      await gotoHome(page)
    })

    test('nothing scrolls sideways and the bar keeps clear of the edges', async ({ page }) => {
      expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0)
      const logo = (await page.locator('.logo').boundingBox())!
      const end = (await page.locator(width <= 700 ? '.menu span' : '.nav').boundingBox())!
      expect(logo.x).toBeGreaterThanOrEqual(16)
      expect(width - end.x - end.width).toBeGreaterThanOrEqual(16)
      expect(end.x).toBeGreaterThanOrEqual(logo.x + logo.width + 8)
    })

    test('hero title and button are in the first window, below the bar', async ({ page }) => {
      const bar = (await page.locator('.bar').boundingBox())!
      for (const selector of ['h1', '#hero .btn']) {
        const box = (await page.locator(selector).boundingBox())!
        expect(box.y, `${selector} top`).toBeGreaterThanOrEqual(bar.height)
        expect(box.x + box.width, `${selector} right`).toBeLessThanOrEqual(width)
        // a phone held sideways has room for the title only
        if (height > 480 || selector === 'h1') expect(box.y + box.height).toBeLessThanOrEqual(height)
      }
    })

    test('no headline or list runs out of its section or the window', async ({ page }) => {
      const out = await page.evaluate(() =>
        [...document.querySelectorAll('main > section')].flatMap((section) => {
          const room = section.getBoundingClientRect()
          return [...section.querySelectorAll('h1, h2, .list, blockquote, .direct a')]
            .filter((el) => {
              const b = el.getBoundingClientRect()
              return b.width && (b.top < room.top || b.bottom > room.bottom + 1 || b.left < 0 || b.right > innerWidth)
            })
            .map((el) => `${section.id} ${el.tagName}`)
        }),
      )
      expect(out).toEqual([])
    })
  })
}

test('the phone menu opens, holds the page behind it and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoHome(page)
  const nav = page.locator('.nav')
  const menu = page.locator('button.menu')
  await expect(nav).toBeHidden()

  await openMenu(page)
  await expect(nav).toBeVisible()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('main')).toHaveAttribute('inert')

  await page.keyboard.press('Escape')
  await expect(nav).toBeHidden()
  await expect(menu).toBeFocused()

  await openMenu(page)
  await nav.getByRole('link', { name: 'Visas' }).click()
  await expect(nav).toBeHidden()
  await expect(page.locator('#visas h2')).toBeInViewport()
})
