import { expect, test } from '@playwright/test'

import { gotoHome, openMenu } from './helpers'

// the chapter in view is marked by a calm wave: under the word on desktop, a wavy edge at the side on phone.
// Nothing stretches: the wave only fades in, and a visitor who asks for reduced motion gets no transition at all.
const style = (page: import('@playwright/test').Page, pseudo: '::before' | '::after') =>
  page.evaluate((p) => {
    const a = document.querySelector('.nav a[aria-current]')
    if (!a) return null
    const s = getComputedStyle(a, p)
    return {
      display: s.display,
      image: s.backgroundImage,
      transform: s.transform,
      transition: s.transitionProperty + ' ' + s.transitionDuration,
      opacity: s.opacity,
      plate: getComputedStyle(a).backgroundColor,
    }
  }, pseudo)

test('desktop: the chapter in view carries a wave line under its word, no plate, no stretching stripe', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await gotoHome(page)
  await page.locator('.nav a[href="#why"]').click()
  await expect.poll(() => style(page, '::after').then((s) => s?.opacity)).toBe('1')
  const wave = await style(page, '::after')
  expect(wave?.image).toContain('svg')
  expect(wave?.transform).toBe('none')
  expect(wave?.transition).not.toContain('transform')
  expect((await style(page, '::before'))?.display).toBe('none')
  expect(wave?.plate).toBe('rgba(0, 0, 0, 0)')
})

test('phone: the chapter in view has a wavy edge at its side, no plate, no stripe', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoHome(page)
  await openMenu(page)
  await page.locator('.nav a[href="#why"]').click()
  await expect.poll(() => style(page, '::before').then((s) => s?.opacity)).toBe('1')
  const edge = await style(page, '::before')
  expect(edge?.image).toContain('svg')
  expect(edge?.transform).toBe('none')
  expect((await style(page, '::after'))?.display).toBe('none')
  expect(edge?.plate).toBe('rgba(0, 0, 0, 0)')
})

test('reduced motion: the wave appears without a transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 800 })
  await gotoHome(page)
  await page.locator('.nav a[href="#why"]').click()
  await expect.poll(() => style(page, '::after').then((s) => s?.opacity)).toBe('1')
  const wave = await style(page, '::after')
  expect(wave?.transition).toMatch(/\b0s$/)
})
