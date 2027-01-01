import { expect, test } from '@playwright/test'

import { gotoHome, slowMachine, yacht } from './helpers'

for (const slow of [false, true])
  test(`the yacht follows the scroll and comes back, always bow first${slow ? ' on a slow machine' : ''}`, async ({
    page,
  }) => {
    // a few hundred frames of software-drawn water are slow when the whole suite runs at once
    test.setTimeout(420_000)
    if (slow) await slowMachine(page)
    await gotoHome(page)
    const start = await page.evaluate(yacht)
    const log = await page.evaluate(async (source) => {
      const look = new Function(`return (${source})()`) as typeof yacht
      const most = document.documentElement.scrollHeight - innerHeight
      let last = look()
      let moving = 0
      let astern = 0
      let furthest = 0
      // down in eight steps and back, a rest after each: long enough for her to sail or to come back
      for (let i = 0; i <= 16 * 90; i++) {
        const step = Math.floor(i / 90)
        if (i % 90 === 0) scrollTo({ top: (most * (step <= 8 ? step : 16 - step)) / 8, behavior: 'instant' })
        await new Promise(requestAnimationFrame)
        const now = look()
        const dx = now.x - last.x
        const dy = now.y - last.y
        const far = Math.hypot(dx, dy)
        // a faded-out yacht may move as she likes: she comes back close to where she is wanted
        if (far > 0.05 && now.seen > 0.05 && last.seen > 0.05) {
          moving++
          if (-Math.sin(now.heading) * dx + Math.cos(now.heading) * dy < -0.05) astern++
        }
        furthest = Math.max(furthest, now.y)
        last = now
      }
      return { moving, astern, furthest }
    }, yacht.toString())
    expect(log.moving).toBeGreaterThan(50)
    expect(log.astern).toBe(0)
    expect(log.furthest).toBeGreaterThan(300)
    // her time is capped per picture, so on a slow machine the way home takes longer
    await expect
      .poll(async () => Math.abs((await page.evaluate(yacht)).y - start.y), { timeout: 30_000 })
      .toBeLessThan(2)
  })

// A film must not wait for the yacht or for its print to be well in view: it rolls as soon as its first pixels are on the screen.
for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const) {
  test(`each film plays as soon as it enters the screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    for (const id of ['marine', 'customs', 'visas', 'concierge', 'motto', 'contact']) {
      // only the first 40 px of the print are on the screen
      await page.evaluate((to) => {
        const top = document.querySelector(`#${to} .film`)!.getBoundingClientRect().top + scrollY
        scrollTo({ top: top - innerHeight + 40, behavior: 'instant' })
      }, id)
      const video = page.locator(`#${id} video`)
      await expect(video).toHaveClass('on')
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
    }
    // and one that has left the screen stops
    await expect.poll(() => page.locator('#marine video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
  })
}

test('reduced motion: no film, no following yacht, she lies at the start and at anchor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await gotoHome(page)
  await expect(page.locator('.boat')).toHaveCount(2)
  await expect(page.locator('.fleet')).toHaveCSS('position', 'absolute')
  await page.locator('#visas .film').scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  await expect(page.locator('video')).toHaveCount(0)
})
