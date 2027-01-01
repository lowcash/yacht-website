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

/* A slow runner may draw only two pictures in the whole fade, so the fade is not sampled frame by frame: the transition
   is caught as the page is marked, held at its middle, and then let run to its end. */
const fadeTo = (page: import('@playwright/test').Page, to: number) =>
  page.evaluate(
    (to) =>
      new Promise<{ ms: number; middle: number; end: number }>((done, failed) => {
        const cue = document.querySelector<HTMLElement>('#hero > .cue')!
        const opacity = () => Number(getComputedStyle(cue).opacity)
        new MutationObserver((_, watch) => {
          watch.disconnect()
          // asking for the animations brings the styles up to date, which starts the transition
          const fade = cue.getAnimations().find((a) => a instanceof CSSTransition && a.transitionProperty === 'opacity')
          if (!fade) return failed(new Error(`no fade: the arrow is at ${opacity()} at once`))
          const ms = Number(fade.effect!.getComputedTiming().endTime)
          fade.pause()
          fade.currentTime = ms / 2
          const middle = opacity()
          fade.finish()
          done({ ms, middle, end: opacity() })
        }).observe(document.documentElement, { attributeFilter: ['class'] })
        scrollTo({ top: to, behavior: 'instant' })
      }),
    to,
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
    for (const [to, end] of [
      [300, 0],
      [0, 1],
    ]) {
      const fade = await fadeTo(page, to)
      expect(fade.ms, `length of the fade to ${end}`).toBeGreaterThanOrEqual(500)
      expect(fade.ms, `length of the fade to ${end}`).toBeLessThanOrEqual(700)
      expect(fade.middle, `half way to ${end}`).toBeGreaterThan(0.05)
      expect(fade.middle, `half way to ${end}`).toBeLessThan(0.95)
      expect(Math.abs(fade.end - end), `at the end of the fade to ${end}`).toBeLessThan(0.05)
    }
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
