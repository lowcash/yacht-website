import { expect, test } from '@playwright/test'

import { gotoHome, yacht } from './helpers'

for (const [width, height] of [
  [667, 375],
  [844, 390],
  [932, 430],
] as const) {
  test(`phone sideways ${width}x${height}: title, sentence and button fit between the bar and the foot`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await gotoHome(page)
    const bar = (await page.locator('.bar').boundingBox())!
    const title = (await page.locator('h1').boundingBox())!
    const button = (await page.locator('.start .btn').boundingBox())!
    expect(title.y).toBeGreaterThanOrEqual(bar.y + bar.height + 8)
    expect(button.y + button.height).toBeLessThanOrEqual(height - 8)
  })
}

test('back at the top the yacht stays bow up, and on the way down she comes about in a circle', async ({ page }) => {
  await gotoHome(page)
  // heading 0 is down the page
  const down = async () => Math.cos((await page.evaluate(yacht)).heading)
  expect(await down()).toBeGreaterThan(0.9)
  await page.evaluate(() => scrollTo({ top: innerHeight * 2, behavior: 'instant' }))
  await page.waitForTimeout(2500)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect.poll(down, { timeout: 20000 }).toBeLessThan(-0.9)
  await page.waitForTimeout(1500)
  expect(await down()).toBeLessThan(-0.9)
  const before = await page.evaluate(yacht)
  // short enough to leave her in the window: out of sight she comes in without a turn
  await page.evaluate(() => scrollTo({ top: innerHeight * 0.4, behavior: 'instant' }))
  let aside = 0
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(50)
    aside = Math.max(aside, Math.abs((await page.evaluate(yacht)).x - before.x))
  }
  expect(aside).toBeGreaterThan(3)
  await expect.poll(down, { timeout: 20000 }).toBeGreaterThan(0.9)
})
