import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

test.describe('Desktop navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await gotoHome(page)
  })

  test('top bar links point at the sections', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Main' })
    await expect(nav.getByRole('link', { name: 'Why us' })).toHaveAttribute('href', '#why')
    await expect(nav.getByRole('link', { name: 'Services' })).toHaveAttribute('href', '#services')
    await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '#contact')
  })

  test('the Contact link scrolls to the contact section', async ({ page }) => {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact' }).click()
    await expect(page.locator('#contact')).toBeInViewport()
  })

  test('the brand link returns to the top', async ({ page }) => {
    await page.locator('#contact').scrollIntoViewIfNeeded()
    await page.locator('a.brand').click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50)
  })
})
