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
    for (const id of ['services', 'why', 'contact']) {
      await expect(page.locator(`#${id}`)).toHaveCount(1)
    }
  })

  test('hero has the brand h1 and the top bar', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Yacht support services')
    await expect(page.locator('header.bar')).toBeVisible()
  })

  test('each service card asks on WhatsApp with its service prefilled', async ({ page }) => {
    const cards = page.locator('#services a.fold')
    await expect(cards).toHaveCount(4)
    for (const card of await cards.all()) {
      await expect(card.locator('.act')).toHaveText('Ask on WhatsApp')
      const href = await card.getAttribute('href')
      expect(href).toMatch(/^https:\/\/wa\.me\/66851904836\?text=/)
      expect(decodeURIComponent(href ?? '')).toMatch(/Service needed: \S+/)
    }
  })

  test('the hero film can be paused and resumed', async ({ page }) => {
    // The autoplay starts from an effect, so the film may already be running or still starting: the control reads
    // "Pause film" only after the film reports it has started. Start it from "Play film" when needed, then toggle.
    const film = page.locator('.hero video')
    const control = page.getByRole('button', { name: /^(Play|Pause) film$/ })
    await expect(control).toBeVisible()
    if ((await control.getAttribute('aria-label')) === 'Play film') {
      await control.click()
    }
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
    await page.getByRole('button', { name: 'Pause film' }).click()
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
    await page.getByRole('button', { name: 'Play film' }).click()
    await expect.poll(() => film.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false)
  })

  test('reduced motion keeps the hero film still', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await expect(page.getByRole('button', { name: 'Play film' })).toBeVisible()
    expect(await page.locator('.hero video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true)
  })

  test('no horizontal overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
