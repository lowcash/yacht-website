import { expect, test } from '@playwright/test'

import { gotoHome, yacht } from './helpers'

test('the yacht sails down with the scroll and comes back, always bow first', async ({ page }) => {
  // 360 frames of software-drawn water are slow when the whole suite runs at once
  test.setTimeout(90_000)
  await gotoHome(page)
  const start = await page.evaluate(yacht)
  const log = await page.evaluate(async (source) => {
    const look = new Function(`return (${source})()`) as typeof yacht
    const most = document.documentElement.scrollHeight - innerHeight
    let last = look()
    let moving = 0
    let astern = 0
    let furthest = 0
    for (let i = 0; i <= 360; i++) {
      const at = i <= 180 ? i / 180 : 2 - i / 180
      scrollTo({ top: most * at, behavior: 'instant' })
      await new Promise(requestAnimationFrame)
      const now = look()
      const dx = now.x - last.x
      const dy = now.y - last.y
      const far = Math.hypot(dx, dy)
      // a longer jump is the yacht entering the window again from its edge
      if (far > 0.05 && far < 12) {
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
  await expect.poll(async () => Math.abs((await page.evaluate(yacht)).y - start.y)).toBeLessThan(2)
})

test('only the film in view plays', async ({ page }) => {
  await gotoHome(page)
  // the first film may already be loaded below the first window, but none plays there
  const rolling = () =>
    page.locator('video').evaluateAll((els) => (els as HTMLVideoElement[]).filter((v) => !v.paused).length)
  expect(await rolling()).toBe(0)
  for (const id of ['marine', 'customs', 'visas', 'concierge', 'motto', 'contact']) {
    await page.evaluate((to) => document.querySelector(`#${to} .film`)?.scrollIntoView({ block: 'center' }), id)
    const video = page.locator(`#${id} video`)
    await expect(video).toHaveClass('on')
    expect(await rolling()).toBe(1)
  }
})

test('reduced motion: no film, no following yacht, she lies at the start and at anchor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await gotoHome(page)
  await expect(page.locator('.boat')).toHaveCount(2)
  await expect(page.locator('.fleet')).toHaveCSS('position', 'absolute')
  await page.locator('#visas .film').scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  await expect(page.locator('video')).toHaveCount(0)
})
