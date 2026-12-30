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

test('back at the top of the page the yacht turns bow down again', async ({ page }) => {
  await gotoHome(page)
  await page.evaluate(() => scrollTo({ top: innerHeight * 2, behavior: 'instant' }))
  await page.waitForTimeout(2500)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  // heading 0 is down the page
  await expect.poll(async () => Math.cos((await page.evaluate(yacht)).heading), { timeout: 20000 }).toBeGreaterThan(0.9)
})
