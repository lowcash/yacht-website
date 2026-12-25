import { type Page, expect } from '@playwright/test'

// The home page (mockup 2026-12-23): the hero is the first h1, the sections are #why, #serve, #services and #contact.
// The hero title is measured with its webfont: until Anton loads, the wider fallback face can overhang the viewport
// for a moment (display swap), so the helper waits for the fonts to settle before any test measures the layout.
export async function gotoHome(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1').first()).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded')
  await page.evaluate(() => document.fonts.ready)
}
