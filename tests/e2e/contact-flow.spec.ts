import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

test.describe('Contact flow', () => {
  test.beforeEach(async ({ page }) => {
    await gotoHome(page)
  })

  test('contact section exposes the WhatsApp, LINE, phone, mail and website links', async ({ page }) => {
    const contact = page.locator('#contact')
    await expect(contact.locator('a[href^="https://wa.me/"]')).toBeVisible()
    await expect(contact.locator('a[href^="https://line.me/"]')).toBeVisible()
    await expect(contact.locator('a[href^="tel:"]')).toHaveCount(1)
    await expect(contact.locator('a[href^="mailto:"]').first()).toBeVisible()
    await expect(contact.locator('a[href="https://pinkladyphuket.com"]')).toHaveCount(1)
  })

  test('the hero reaches the contact section through the top bar', async ({ page }) => {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact' }).click()
    await expect(page.locator('#contact')).toBeInViewport()
  })
})
