import { type Page, expect } from '@playwright/test'

// The home page (mockup 2026-12-23): the hero is the first h1, the sections are #why, #serve, #services and #contact.
export async function gotoHome(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1').first()).toBeVisible()
}
