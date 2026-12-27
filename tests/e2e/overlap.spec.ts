import { type Page, expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

const PHONES: [number, number][] = [
  [320, 640],
  [360, 740],
  [390, 664],
  [390, 844],
  [430, 932],
]

/** Names of the things that lie on the hero button: the scroll cue (while it shows) and the yacht. */
const onButton = (page: Page) =>
  page.evaluate(() => {
    const button = document.querySelector('#hero .btn')!.getBoundingClientRect()
    return ['.cue', '.boat'].filter((selector) => {
      const el = document.querySelector(selector)!
      const box = el.getBoundingClientRect()
      return (
        getComputedStyle(el).visibility !== 'hidden' &&
        box.left < button.right &&
        box.right > button.left &&
        box.top < button.bottom &&
        box.bottom > button.top
      )
    })
  })

for (const [width, height] of PHONES) {
  test(`neither the scroll cue nor the yacht lies on the button at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    expect(await onButton(page)).toEqual([])
    for (let at = 40; at <= height; at += 40) {
      await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), at)
      await page.waitForTimeout(150)
      expect(await onButton(page), `scrolled ${at}`).toEqual([])
    }
  })
}
