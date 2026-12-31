import { expect, test } from '@playwright/test'

import { gotoHome } from './helpers'

const SIZES: [number, number][] = [
  [1280, 800],
  [1440, 900],
  [1920, 1080],
  [844, 390],
  [390, 844],
  [375, 667],
]

/** What the visitor should see on the two maps: left, top, right, bottom in 1% of the page width. */
type Place = [name: string, left: number, top: number, right: number, bottom: number]
const WIDE: Place[] = [
  ['pontoon', 63.5, 68, 100, 93],
  ['rocks', 78, 109, 100, 150],
  ['jetty and seaplane', 53, 219, 100, 241],
  ['beach', 63, 241, 100, 284],
  ['small island', 63, 314, 79, 332],
  ['long island', 7, 361, 38, 374],
  ['sandbank island', 44, 385, 71, 398],
  ['round island', 1, 395, 29, 416],
]
const PHONE: Place[] = [
  ['pontoon', 0, 191, 66, 235],
  ['rocks', 0, 352, 34, 402],
  ['jetty, seaplane and beach', 0, 655, 67, 746],
  ['long island', 1, 1111, 51, 1128],
  ['sandbank island', 61, 1150, 100, 1168],
  ['round island', 0, 1166, 37, 1200],
]

for (const [width, height] of SIZES) {
  test.describe(`at ${width}x${height}`, () => {
    test.beforeEach(async ({ page }, testInfo) => {
      // a phone browser has a phone screen: the wide maps are walked on the desktop browser only
      test.skip(testInfo.project.name === 'mobile-safari' && width > 700, 'the wide maps belong to the desktop browser')
      // a slow runner (CI) draws each frame more slowly: CPU_SLOW=4 makes this machine as slow as one, to catch it here
      if (process.env.CPU_SLOW && testInfo.project.name === 'desktop-chrome') {
        const cdp = await page.context().newCDPSession(page)
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU_SLOW) })
      }
      // her course does not depend on the drawn water, and software WebGL and films would make every frame slow
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
          return kind.startsWith('webgl') ? null : get.call(this, kind as '2d', ...(rest as []))
        } as typeof get
      })
      await page.route('**/*.mp4', (route) => route.abort())
      await page.setViewportSize({ width, height })
      await gotoHome(page)
    })

    test('no film and no words lie on a landmark of the map', async ({ page }) => {
      const covered = await page.evaluate(
        (places) => {
          const unit = document.documentElement.clientWidth / 100
          return [...document.querySelectorAll('.scene > :not(.cue), .start > *')].flatMap((el) => {
            const box = el.getBoundingClientRect()
            const top = box.top + scrollY
            return places
              .filter(
                ([, l, t, r, b]) =>
                  box.width &&
                  box.left < r * unit &&
                  box.right > l * unit &&
                  top < b * unit &&
                  top + box.height > t * unit,
              )
              .map(([name]) => `${el.closest('section')!.id} ${el.className || el.tagName} on the ${name}`)
          })
        },
        width <= 700 ? PHONE : WIDE,
      )
      expect(covered).toEqual([])
    })

    test('under way the yacht never passes over a film or a word, down the page and back', async ({ page }) => {
      test.setTimeout(180_000)
      const hits = await page.evaluate(async () => {
        const boat = document.querySelector('.boat')!
        // the box of a film, a list or a button; for headlines and paragraphs the lines themselves
        const things = [
          ...document.querySelectorAll('main .film, main .list, main .btn, main h1, main h2, main p, main blockquote'),
        ].flatMap((el) => {
          const lines = document.createRange()
          lines.selectNodeContents(el)
          const boxes = el.matches('.film, .list, .btn') ? [el.getBoundingClientRect()] : [...lines.getClientRects()]
          return boxes
            .filter((b) => b.width)
            .map((b) => ({
              name: `${el.closest('section')!.id} ${el.className || el.tagName}`,
              left: b.left,
              right: b.right,
              top: b.top + scrollY,
              bottom: b.bottom + scrollY,
            }))
        })
        const unit = document.documentElement.clientWidth / 100
        const hits = new Map<string, string>()
        let returning = 0
        const look = () => {
          const b = boat.getBoundingClientRect()
          if (b.bottom < 0 || b.top > innerHeight) return
          // coming about (a wide circle, the author's wish) and easing back to her course, she may cross a print or words
          const m = new DOMMatrix(getComputedStyle(boat).transform)
          if (Math.abs(m.b) / Math.hypot(m.a, m.b) > 0.25) returning = 150
          if (returning-- > 0) return
          for (const t of things)
            if (b.left < t.right && b.right > t.left && b.top + scrollY < t.bottom && b.bottom + scrollY > t.top) {
              const at = `${Math.round((b.left + b.width / 2) / unit)},${Math.round((b.top + scrollY + b.height / 2) / unit)}`
              hits.set(t.name, `${t.name}: yacht at ${at}, page at ${Math.round(scrollY / unit)}`)
            }
        }
        const max = document.documentElement.scrollHeight - innerHeight
        const rest = async (frames: number) => {
          for (let i = 0; i < frames; i++) {
            await new Promise(requestAnimationFrame)
            look()
          }
        }
        // read down, read up, then turn round again and again in the middle of the page
        const go = async (to: number, step: number) => {
          while (Math.abs(scrollY - to) > 1) {
            scrollTo({
              top: to > scrollY ? Math.min(to, scrollY + step) : Math.max(to, scrollY - step),
              behavior: 'instant',
            })
            await rest(1)
          }
          await rest(30)
        }
        // the steps are at most 120 frames a pass, so a long page costs no more frames than a short one
        const step = Math.max(innerHeight / 24, max / 120)
        await go(max, step)
        await go(0, step)
        for (let at = 0.1; at < 0.8; at += 0.15) {
          await go(max * at, step * 3)
          await go(max * (at - 0.07), step)
        }
        return [...hits.values()]
      })
      expect(hits).toEqual([])
    })
  })
}
