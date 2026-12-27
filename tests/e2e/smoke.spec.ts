import { expect, test } from '@playwright/test'

import { content } from '../../src/content'
import { SECTION_IDS } from '../../src/lib/constants'
import { gotoHome } from './helpers'

test.describe('Smoke — page load', () => {
  test('title, headline and all chapters are there, without console errors', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    await gotoHome(page)
    await expect(page).toHaveTitle(content.seo.title)
    await expect(page.locator('h1')).toHaveText('Yacht support services')
    await expect(page.locator('header.bar')).toBeVisible()
    for (const id of SECTION_IDS) await expect(page.locator(`section#${id}`)).toHaveCount(1)
    expect(errors).toEqual([])
  })

  test('the page is complete before any script runs', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('#visas .list li')).toHaveCount(content.visas.items.length)
    await expect(page.locator('.boat')).toBeInViewport()
    await context.close()
  })
})
