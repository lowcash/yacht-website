import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

/* The arrow at the foot of the first window fades out as the visitor scrolls and fades back when they return to the top:
   no hard cut either way, and no fade at all for a visitor who asks for reduced motion. */
const opacityOver = (page: import('@playwright/test').Page, to: number, ms: number) =>
  page.evaluate(
    ([to, ms]) =>
      new Promise<number[]>((done) => {
        const cue = document.querySelector<HTMLElement>('#hero > .cue')!
        const seen: number[] = []
        const started = performance.now()
        scrollTo({ top: to, behavior: 'instant' })
        const tick = () => {
          seen.push(Number(getComputedStyle(cue).opacity))
          if (performance.now() - started < ms) requestAnimationFrame(tick)
          else done(seen)
        }
        tick()
      }),
    [to, ms] as const,
  )

test.describe('scroll arrow', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await gotoHome(page)
    await expect
      .poll(() => page.evaluate(() => Number(getComputedStyle(document.querySelector('#hero > .cue')!).opacity)))
      .toBe(1)
  })

  test('fades out when she scrolls away and fades back at the top', async ({ page }) => {
    const down = await opacityOver(page, 300, 700)
    expect(
      down.some((o) => o > 0.05 && o < 0.95),
      `opacities on the way out: ${down.join(' ')}`,
    ).toBe(true)
    expect(down.at(-1)).toBeLessThan(0.05)

    const up = await opacityOver(page, 0, 700)
    expect(
      up.some((o) => o > 0.05 && o < 0.95),
      `opacities on the way back: ${up.join(' ')}`,
    ).toBe(true)
    expect(up.at(-1)).toBeGreaterThan(0.95)
  })
})

test.describe('scroll arrow with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('changes at once', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await gotoHome(page)
    const down = await opacityOver(page, 300, 300)
    expect(
      down.some((o) => o > 0.05 && o < 0.95),
      `opacities: ${down.join(' ')}`,
    ).toBe(false)
    expect(down.at(-1)).toBe(0)
  })
})
