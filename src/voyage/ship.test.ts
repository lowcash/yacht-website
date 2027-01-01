/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

import { type Chart, PHONE, WIDE, along, bearing, sizeAt, spot } from './chart'
import { createShip } from './ship'

const maps = [
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
] as const

/* She may carry her way past either end of the course: the place and the distance sailed must stay each other's
   reverse there, or she would creep while lying still. */
it.each(maps)('the %s course reads the same both ways beyond its ends', (_, chart) => {
  for (const y of [chart.start - 9, chart.end + 9]) expect(along(chart, spot(chart, y).s).y).toBeCloseTo(y, 6)
})

/* Real turns are wide ones: no bend of the course is tighter than two hull lengths. */
it.each(maps)('the %s course bends no tighter than two hull lengths', (_, chart) => {
  let tightest = Infinity
  for (let y = chart.start + 2; y < chart.end - 2; y++) {
    const turn = Math.abs(bearing(chart, y + 1) - bearing(chart, y - 1)) / 2
    tightest = Math.min(tightest, 1 / Math.cos(bearing(chart, y)) / turn / (chart.len * sizeAt(chart, y)))
  }
  expect(tightest).toBeGreaterThan(2)
})

/** Sails the window through these moves, a picture each, and notes what a visitor could see of her. */
function voyage(chart: Chart, view: number, moves: number[], from: number) {
  const ship = createShip(chart)
  const dt = 1 / 60
  let top = from
  ship.lay(top + view / 2, 1)
  let last = ship.place
  const most = { speed: 0, turn: 0, drift: 0, pops: 0 }
  for (const move of moves) {
    top = Math.min(chart.end - view * 0.5, Math.max(0, top + move))
    for (let i = 0; i < 4; i++) ship.steer(dt / 4, top + view / 2, 0, top, view)
    const now = ship.place
    const step = Math.hypot(now.x - last.x, now.y - last.y)
    // what cannot be seen may go where it likes
    const inSight = (y: number) => y > top - chart.len * 0.55 && y < top + view + chart.len * 0.55
    // she must never pop up inside the window
    if (inSight(now.y) && step > chart.len * 0.2) most.pops++
    if (inSight(now.y) && inSight(last.y)) {
      most.speed = Math.max(most.speed, step / dt / chart.len)
      const angle = now.a - last.a
      most.turn = Math.max(most.turn, Math.abs(angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI) / dt)
      if (step > 0.01) {
        const cos = ((now.x - last.x) * -Math.sin(now.a) + (now.y - last.y) * Math.cos(now.a)) / step
        most.drift = Math.max(most.drift, (Math.acos(Math.min(1, cos)) * 180) / Math.PI)
      }
    }
    last = now
  }
  return { ...most, end: ship.place, top, resting: ship.resting }
}

describe.each(maps)('the yacht on the %s map', (_, chart, view) => {
  const rest = Array<number>(900).fill(0)
  const walk = (n: number, by: number) => Array<number>(n).fill(by)

  it.each([
    ['a walk down and back', [...walk(600, view / 300), ...walk(600, -view / 300)]],
    ['jumps', [view * 2, ...walk(200, 0), -view * 1.5, ...walk(200, 0), view * 0.4, ...walk(100, 0), -view * 0.4]],
    ['a restless page', Array.from({ length: 900 }, (_, i) => (i % 40 ? 0 : (i % 80 ? -0.8 : 1.1) * view))],
  ])('sails calmly, bow first, and arrives: %s', (__, moves) => {
    const log = voyage(chart, view, [...moves, ...rest], chart.end * 0.3)
    expect(log.speed).toBeLessThan(4.45)
    expect(log.turn).toBeLessThan(2.2)
    expect(log.drift).toBeLessThan(6)
    expect(log.pops).toBe(0)
    // in the window, and at the place wanted or lying a little beyond it, never short of it
    expect(log.end.y).toBeGreaterThan(log.top - chart.len)
    expect(log.end.y).toBeLessThan(log.top + view + chart.len)
    expect(log.resting).toBe(true)
  })
})

/* The real chart: the picture of open water the page itself reads (8 bit grey, one pixel a map unit). */
function chartWater(name: string) {
  const file = readFileSync(`public/img/map/${name}-water.png`)
  const parts: Buffer[] = []
  let w = 0
  let h = 0
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) {
    const kind = file.toString('ascii', at + 4, at + 8)
    const body = file.subarray(at + 8, at + 8 + file.readUInt32BE(at))
    if (kind === 'IHDR') [w, h] = [body.readUInt32BE(0), body.readUInt32BE(4)]
    if (kind === 'IDAT') parts.push(body)
  }
  const raw = inflateSync(Buffer.concat(parts))
  const px = new Uint8Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const left = x ? px[y * w + x - 1] : 0
      const up = y ? px[(y - 1) * w + x] : 0
      const corner = x && y ? px[(y - 1) * w + x - 1] : 0
      const guess = left + up - corner
      const [l, u, c] = [left, up, corner].map((q) => Math.abs(guess - q))
      const paeth = l <= u && l <= c ? left : u <= c ? up : corner
      const add = [0, left, up, (left + up) >> 1, paeth][raw[y * (w + 1)]]
      px[y * w + x] = raw[y * (w + 1) + 1 + x] + add
    }
  const clip = (v: number, most: number) => Math.min(most, Math.max(0, Math.round(v)))
  return (x: number, y: number) => px[clip(y, h - 1) * w + clip(x, w - 1)] / 255
}

/** Her hull as the browser test sees it: five points across and seven along her picture, the bow narrower. */
function onLand(chart: Chart, water: (x: number, y: number) => number, y: number, a: number) {
  const x = spot(chart, y).x
  const k = chart.len * sizeAt(chart, y)
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  for (let i = -3; i <= 3; i++)
    for (let j = -2; j <= 2; j++) {
      const forth = (i / 7) * (798 / 750) * k
      const across = (j / 6) * (262 / 750) * k * (i > 1 ? 0.5 : 1)
      const px = x + across * cos - forth * sin
      if (px >= 0 && px < 100 && water(px, y + across * sin + forth * cos) < 0.5) return true
    }
  return false
}

// a phone is never asked to go above its first window: the course there hugs the coast
it.each([
  ['wide', WIDE, 0],
  ['phone', PHONE, 130],
] as const)('the %s course keeps her off the land both ways', (name, chart, from) => {
  const water = chartWater(name)
  const fouls: number[] = []
  for (let y = from; y <= chart.end; y++)
    for (const turn of [0, Math.PI]) if (onLand(chart, water, y, bearing(chart, y) + turn)) fouls.push(y)
  expect(fouls).toEqual([])
})

/* An ordinary scroll, some 600 pixels a second on a desktop, must not lose her. */
it('keeps the yacht in the window through an ordinary scroll', () => {
  const ship = createShip(WIDE)
  const view = 62.5
  const dt = 1 / 60
  let top = 0
  ship.lay(top + view / 2, 1)
  let gone = 0
  for (let f = 0; f < 60 * 6; f++) {
    top += 47 * dt
    ship.steer(dt, top + view / 2, 0, top, view)
    if (ship.place.y < top - WIDE.len / 2) gone++
  }
  expect(gone).toBe(0)
})
