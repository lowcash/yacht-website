import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

// She sails on open sea only: at no scroll position may her hull lie on land (the chart's water mask) or on a print.
test('the yacht keeps to open sea, all the way down and back', async ({ page }) => {
  test.setTimeout(120_000)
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
          if (py < scrollY || py > scrollY + innerHeight) continue
          const mx = Math.min(image.width - 1, Math.max(0, Math.round(px / unit)))
          const my = Math.min(image.height - 1, Math.max(0, Math.round(py / unit)))
          const land = mask[4 * (my * image.width + mx)] < 128
          const print = prints.some((r) => px > r.left && px < r.right && py > r.top && py < r.bottom)
          if (land || print)
            fouls.push(`${land ? 'land' : 'print'} at ${Math.round(px / unit)},${Math.round(py / unit)}`)
        }
    }

    const max = document.documentElement.scrollHeight - innerHeight
    // down the whole page, then back up, resting now and then
    for (const to of [max, 0]) {
      while (Math.abs(scrollY - to) > 1) {
        scrollTo({ top: to > scrollY ? Math.min(to, scrollY + 40) : Math.max(to, scrollY - 40), behavior: 'instant' })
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
