import { expect, test } from '@playwright/test'

import { content } from '../../src/content'
import { gotoHome, openMenu } from './helpers'

test.describe('Contact flow', () => {
  test.beforeEach(async ({ page }) => {
    await gotoHome(page)
  })

  test('contact section offers WhatsApp, LINE, phone and mail', async ({ page }) => {
    const contact = page.locator('#contact')
    await expect(contact.locator('a[href^="https://wa.me/"]:visible')).toHaveCount(1)
    await expect(contact.locator('a[href^="https://line.me/"]:visible')).toHaveCount(1)
    await expect(contact.locator('a[href="tel:+66851904836"]')).toBeVisible()
    await expect(contact.locator(`a[href="mailto:${content.contacts.email}"]`)).toBeVisible()
  })

  test('every WhatsApp link starts the same enquiry', async ({ page }) => {
    const links = page.locator('a[href^="https://wa.me/"]')
    expect(await links.count()).toBeGreaterThan(2)
    for (const link of await links.all()) {
      const url = new URL((await link.getAttribute('href')) ?? '')
      expect(url.pathname).toBe(`/${content.contacts.whatsapp}`)
      expect(url.searchParams.get('text')).toBe(content.contacts.enquiry)
    }
  })

  test('the founder has her portrait and name plate', async ({ page }) => {
    const portrait = page.getByRole('img', { name: content.contact.founderPhoto })
    await portrait.scrollIntoViewIfNeeded()
    await expect(portrait).toBeVisible()
    await expect.poll(() => portrait.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0)
    await expect(page.locator('figcaption')).toContainText(content.contact.founder)
    await expect(page.locator('figcaption')).toContainText(content.contact.founderRole)
  })

  test('the top bar leads to the contact section', async ({ page }) => {
    await openMenu(page)
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Contact' }).click()
    await expect(page.locator('.talk')).toBeInViewport()
  })
})
