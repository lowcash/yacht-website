import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

test.describe('Smoke — page load', () => {
  test.beforeEach(async ({ page }) => {
    await gotoHome(page)
  })

  test('page title is set', async ({ page }) => {
    await expect(page).toHaveTitle(/Pink Lady Yachting Services/)
  })

  test('all main sections exist exactly once', async ({ page }) => {
    for (const id of ['why', 'serve', 'services', 'contact']) {
      await expect(page.locator(`#${id}`)).toHaveCount(1)
    }
  })

  test('hero has the brand h1 and the top bar', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Your premier partner for seamless yachting in Thailand')
    await expect(page.locator('header.topbar')).toBeVisible()
  })

  test('the services section lists its four services', async ({ page }) => {
    await expect(page.locator('#services .svc-grid > div')).toHaveCount(4)
  })

  test('no horizontal overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
