import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

// She sails on open sea only: at no scroll position may her hull lie on land (the chart's water mask) or on a print.
test('the yacht keeps to open sea, all the way down and back', async ({ page }) => {
  test.setTimeout(300_000)
  await gotoHome(page)
  const fouls = await page.evaluate(async () => {
    const boat = document.querySelector<HTMLElement>('.boat')!
    const unit = document.documentElement.clientWidth / 100
    const phone = matchMedia('(max-width: 700px)').matches
    const image = new Image()
    image.src = `/img/map/${phone ? 'phone' : 'wide'}-water.png`
    await image.decode()
    const ctx = Object.assign(document.createElement('canvas'), {
      width: image.width,
      height: image.height,
    }).getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const mask = ctx.getImageData(0, 0, image.width, image.height).data
    const prints = [...document.querySelectorAll('.film')].map((el) => {
      const box = el.getBoundingClientRect()
      return { left: box.left, right: box.right, top: box.top + scrollY, bottom: box.bottom + scrollY }
    })
    const fouls: string[] = []

    const look = () => {
      const m = new DOMMatrix(getComputedStyle(boat).transform)
      const k = Math.hypot(m.a, m.b)
      const x = m.e + boat.offsetWidth / 2
      const y = m.f + boat.offsetHeight / 2 + scrollY
      // the hull as five points across and seven along, inside its outline
      for (let i = -3; i <= 3; i++)
        for (let j = -2; j <= 2; j++) {
          const along = (i / 7) * boat.offsetHeight * k
          const across = (j / 6) * boat.offsetWidth * k * (i > 1 ? 0.5 : 1)
          const px = x + (across * m.a - along * m.b) / k
          const py = y + (across * m.b + along * m.a) / k
          // what is outside the window is not seen
          if (py < scrollY || py > scrollY + innerHeight || px < 0 || px >= 100 * unit) continue
          const mx = Math.min(image.width - 1, Math.max(0, Math.round(px / unit)))
          const my = Math.min(image.height - 1, Math.max(0, Math.round(py / unit)))
          const land = mask[4 * (my * image.width + mx)] < 128
          const print = prints.some((r) => px > r.left && px < r.right && py > r.top && py < r.bottom)
          if (land || print)
            fouls.push(`${land ? 'land' : 'print'} at ${Math.round(px / unit)},${Math.round(py / unit)}`)
        }
    }

    const max = document.documentElement.scrollHeight - innerHeight
    // down the whole page, then back up, resting now and then. The steps are small: a slow machine gives her more time
    // per scrolled pixel, so she follows the whole course closely, and a fast one must be held to the same
    for (const to of [max, 0]) {
      while (Math.abs(scrollY - to) > 1) {
        scrollTo({ top: to > scrollY ? Math.min(to, scrollY + 16) : Math.max(to, scrollY - 16), behavior: 'instant' })
        await new Promise(requestAnimationFrame)
        look()
      }
      for (let i = 0; i < 60; i++) {
        await new Promise(requestAnimationFrame)
        look()
      }
    }
    return [...new Set(fouls)]
  })
  expect(fouls).toEqual([])
})

test('the yacht never runs aground, turning back and forth anywhere on the page', async ({ page }) => {
  test.setTimeout(300_000)
  await gotoHome(page)
  const fouls = await page.evaluate(async () => {
    const boat = document.querySelector<HTMLElement>('.boat')!
    const unit = document.documentElement.clientWidth / 100
    const phone = matchMedia('(max-width: 700px)').matches
    const image = new Image()
    image.src = `/img/map/${phone ? 'phone' : 'wide'}-water.png`
    await image.decode()
    const ctx = Object.assign(document.createElement('canvas'), {
      width: image.width,
      height: image.height,
    }).getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const mask = ctx.getImageData(0, 0, image.width, image.height).data
    const fouls: string[] = []

    const look = () => {
      const m = new DOMMatrix(getComputedStyle(boat).transform)
      const k = Math.hypot(m.a, m.b)
      const x = m.e + boat.offsetWidth / 2
      const y = m.f + boat.offsetHeight / 2 + scrollY
      // the hull as five points across and seven along, inside its outline
      for (let i = -3; i <= 3; i++)
        for (let j = -2; j <= 2; j++) {
          const along = (i / 7) * boat.offsetHeight * k
          const across = (j / 6) * boat.offsetWidth * k * (i > 1 ? 0.5 : 1)
          const px = x + (across * m.a - along * m.b) / k
          const py = y + (across * m.b + along * m.a) / k
          // what is outside the window is not seen
          if (py < scrollY || py > scrollY + innerHeight || px < 0 || px >= 100 * unit) continue
          const mx = Math.min(image.width - 1, Math.max(0, Math.round(px / unit)))
          const my = Math.min(image.height - 1, Math.max(0, Math.round(py / unit)))
          const land = mask[4 * (my * image.width + mx)] < 128
          if (land) fouls.push(`land at ${Math.round(px / unit)},${Math.round(py / unit)}`)
        }
    }

    const max = document.documentElement.scrollHeight - innerHeight
    // to and fro all the way down: every change of direction makes her come about
    const go = async (to: number) => {
      while (Math.abs(scrollY - to) > 1) {
        scrollTo({ top: to > scrollY ? Math.min(to, scrollY + 40) : Math.max(to, scrollY - 40), behavior: 'instant' })
        await new Promise(requestAnimationFrame)
        look()
      }
      for (let i = 0; i < 45; i++) {
        await new Promise(requestAnimationFrame)
        look()
      }
    }
    for (let at = 0.1; at <= 1; at += 0.09) {
      await go(max * at)
      await go(max * (at - 0.08))
    }
    await go(max)
    await go(max * 0.85)
    await go(max)
    return [...new Set(fouls)]
  })
  expect(fouls).toEqual([])
})

// However fast the page is scrolled, she never jumps: between two frames she moves on the map by a bounded step.
test('the yacht never jumps, however the page is scrolled', async ({ page }) => {
  test.setTimeout(120_000)
  // a slow runner (CI) draws each frame more slowly: CPU_SLOW=4 makes this machine as slow as one
  if (process.env.CPU_SLOW && test.info().project.name === 'desktop-chrome') {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU_SLOW) })
  }
  await gotoHome(page)
  const worst = await page.evaluate(async () => {
    const boat = document.querySelector<HTMLElement>('.boat')!
    const frame = () => new Promise<number>(requestAnimationFrame)
    const max = document.documentElement.scrollHeight - innerHeight
    const at = () => {
      const m = new DOMMatrix(getComputedStyle(boat).transform)
      const screen = m.f + boat.offsetHeight / 2
      return { x: m.e, y: screen + scrollY, seen: screen > -boat.offsetHeight / 2 && screen < innerHeight }
    }
    let last = at()
    let then = await frame()
    let worst = 0
    const look = async () => {
      const time = await frame()
      const now = at()
      // as a share of the fastest she may go in the time between these two looks
      const may = 1.6 * innerHeight * Math.min(0.1, Math.max(1 / 60, (time - then) / 1000)) + 4
      const r = now.seen && last.seen ? Math.hypot(now.x - last.x, now.y - last.y) / may : 0
      worst = Math.max(worst, r)
      last = now
      then = time
    }
    const go = async (to: number, step: number) => {
      while (Math.abs(scrollY - to) > 1) {
        const next = to > scrollY ? Math.min(to, scrollY + step) : Math.max(to, scrollY - step)
        scrollTo({ top: next, behavior: 'instant' })
        await look()
      }
      for (let i = 0; i < 90; i++) await look()
    }
    await go(max, 80)
    await go(max - 4 * innerHeight, 12)
    await go(max, max)
    await go(max / 3, max)
    await go(0, 30)
    return worst
  })
  expect(worst).toBeLessThan(1)
})
