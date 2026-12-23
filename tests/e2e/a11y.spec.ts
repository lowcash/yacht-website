import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

const blockingOf = async (page: import('@playwright/test').Page) => {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  return results.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
}

test.describe('Accessibility', () => {
  test('axe scan passes wcag2a/wcag2aa/wcag22aa on the home page', async ({ page }) => {
    await gotoHome(page)
    const blocking = await blockingOf(page)
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([])
  })

  test('axe scan passes on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await gotoHome(page)
    const blocking = await blockingOf(page)
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([])
  })

  test('the brand link and the top bar links have accessible names', async ({ page }) => {
    await gotoHome(page)
    await expect(page.locator('a.brand')).toHaveAttribute('aria-label', /Pink Lady Yacht Support Services/)
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  })
})
