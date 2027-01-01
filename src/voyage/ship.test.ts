/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

import { type Chart, PHONE, WIDE, along, sizeAt, spot } from './chart'
import { createShip } from './ship'

/* The page runs ahead of her and back, in jumps and steps; on screen she may never jump, and never lie forgotten. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map', (_, chart, view) => {
  it.each([
    ['open sea, she turns', 1],
    ['no room at all, she goes astern', 0],
  ])('moves smoothly: %s', (__, water) => {
    const ship = createShip(chart, { water: () => water, busy: [], solid: [] })
    const dt = 1 / 60
    let top = chart.end - view
    ship.lay(top + view / 2, 1)
    let last = ship.place
    let most = 0
    let late = 0
    // to the end and back up: at a walk, then in one jump, then a long rest
    const moves = [...Array(240).fill(-view / 120), -view * 2, ...Array(180).fill(0), view, ...Array(180).fill(0)]
    for (const move of moves) {
      top = Math.min(chart.end - view * 0.3, Math.max(0, top + move))
      const to = top + view / 2
      for (let i = 0; i < 4; i++) ship.steer(dt / 4, to, 0, top, view)
      const now = ship.place
      const seen = (y: number) => y > top - chart.len / 2 && y < top + view + chart.len / 2
      if (seen(now.y) && seen(last.y)) most = Math.max(most, Math.hypot(now.x - last.x, now.y - last.y))
      last = now
      late = Math.abs(now.y - to)
    }
    expect(most).toBeLessThan(view * 0.88 * dt)
    expect(late).toBeLessThan(chart.len)
  })
})

/* She may carry her way past either end of the course: the place and the distance sailed must stay each other's
   reverse there, or she would creep while lying still. */
it.each([
  ['wide', WIDE],
  ['phone', PHONE],
])('the %s course reads the same both ways beyond its ends', (_, chart) => {
  for (const y of [chart.start - 9, chart.end + 9]) expect(along(chart, spot(chart, y).s).y).toBeCloseTo(y, 6)
})

/* A reversal is a turn, not a spring: her speed, her rate of turn and their changes stay within what a hull can do. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map, reversal', (_, chart, view) => {
  it.each([
    // the page turns round every few seconds; then again before she has come about
    ['open sea', 1, 120, 60, 2.2],
    ['channel with land', 0.6, 120, 60, 2.2],
    ['no room', 0, 120, 60, 2.2],
    ['restless page', 1, 27, 13, 2.9],
    ['very restless page', 1, 10, 5, 2.9],
  ])('bounded speed, turn and acceleration: %s', (__, water, scrolling, still, accel) => {
    const ship = createShip(chart, { water: () => water, busy: [], solid: [] })
    const dt = 1 / 60
    let top = chart.end - view
    ship.lay(top + view / 2, 1)
    const moves = [-1, 1, -1, 1, -1, 1].flatMap((way) => [
      ...Array(scrolling).fill((way * view) / 60),
      ...Array(still).fill(0),
    ])
    let last = ship.place
    /* speed and rate of turn of the frame before, when she was in sight */
    let before: [number, number] | null = null
    const most = { speed: 0, accel: 0, turn: 0, turnAccel: 0 }
    for (const move of moves) {
      top = Math.min(chart.end - view * 0.3, Math.max(0, top + move))
      const to = top + view / 2
      for (let i = 0; i < 4; i++) ship.steer(dt / 4, to, 0, top, view)
      const now = ship.place
      // her hull on screen: she is only re-entered from beyond the window's edge, out of sight
      const seen = (y: number) => y > top - chart.len / 2 && y < top + view + chart.len / 2
      const speed = Math.hypot(now.x - last.x, now.y - last.y) / dt
      const angle = now.a - last.a
      const turn = (angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI) / dt
      const inSight = seen(now.y) && seen(last.y)
      if (inSight) {
        most.speed = Math.max(most.speed, speed)
        most.turn = Math.max(most.turn, Math.abs(turn))
        if (before) {
          most.accel = Math.max(most.accel, Math.abs(speed - before[0]) / dt)
          most.turnAccel = Math.max(most.turnAccel, Math.abs(turn - before[1]) / dt)
        }
      }
      before = inSight ? [speed, turn] : null
      last = now
    }
    expect(most.speed).toBeLessThan(view * 0.86)
    expect(most.accel).toBeLessThan(view * accel)
    expect(most.turn).toBeLessThan(3.5)
    expect(most.turnAccel).toBeLessThan(16.7)
  })
})

/* Wanted a little way ahead, she sails there, arrives and stays: no overshoot, no creeping past the place. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map, arriving', (_, chart, view) => {
  it('arrives and does not overshoot', () => {
    const ship = createShip(chart, { water: () => 1, busy: [], solid: [] })
    const dt = 1 / 60
    const start = chart.end - view
    ship.lay(start + view / 2, 1)
    const top = start
    const to = start + view / 2 + view * 0.3
    let furthest = 0
    let last = ship.place.y
    let speed = 0
    let jolt = 0
    for (let i = 0; i < 900; i++) {
      for (let j = 0; j < 4; j++) ship.steer(dt / 4, to, 0, top, view)
      furthest = Math.max(furthest, ship.place.y - to)
      const now = (ship.place.y - last) / dt
      jolt = Math.max(jolt, Math.abs(now - speed) / dt)
      speed = now
      last = ship.place.y
    }
    // no step when she sets off, nor when she gets there
    expect(jolt).toBeLessThan(view * 2.1)
    expect(furthest).toBeLessThan(0.5)
    expect(Math.abs(ship.place.y - to)).toBeLessThan(chart.len * 0.2)
    expect(ship.resting).toBe(true)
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

const seas = [
  ['wide', WIDE, 62.5, chartWater('wide')],
  ['phone', PHONE, 216, chartWater('phone')],
] as const

/** Her hull as the browser test sees it: five points across and seven along her picture, the bow narrower. */
function onLand(chart: Chart, water: (x: number, y: number) => number, x: number, y: number, a: number) {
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

/** Every way a page is scrolled, as the window top's moves, a picture each. */
function patterns(view: number) {
  let seed = 7
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rest = (n: number) => Array<number>(n).fill(0)
  const walk = (n: number, by: number) => Array<number>(n).fill(by)
  return {
    jumps: Array.from({ length: 1500 }, (_, i) => (i % 50 === 0 ? view * 1.6 * (r() - 0.5) : 0)),
    restless: Array.from({ length: 900 }, (_, i) => (i % 9 === 0 ? view * 0.8 * (r() - 0.5) : 0)),
    jitter: Array.from({ length: 900 }, () => view * 0.05 * (r() - 0.5)),
    reversals: Array.from({ length: 24 }, () => [
      ...walk(50, -view / 60),
      ...rest(70),
      ...walk(18, view / 60),
      ...rest(100),
    ]).flat(),
    nudges: Array.from({ length: 30 }, (_, i) => [(i % 2 ? 0.3 : -0.45) * view, ...rest(100)]).flat(),
    down: [...walk(1500, view / 90), ...walk(1500, -view / 90), ...rest(200)],
  }
}

/** Sails one pattern on the real chart, looking at every picture in which she is in sight. */
function voyage(chart: Chart, view: number, water: (x: number, y: number) => number, moves: number[], from: number) {
  const ship = createShip(chart, { water, busy: [], solid: [] })
  const dt = 1 / 60
  // a phone is never asked to go above its first window: the course there hugs the coast
  const low = chart === PHONE ? 60 : 0
  const high = chart.end - view * 0.3
  let top = Math.min(high, Math.max(low, from))
  ship.lay(top + view / 2, 1)
  let last = ship.place
  let drift = 0
  const fouls: string[] = []
  for (const move of moves) {
    top = Math.min(high, Math.max(low, top + move))
    for (let i = 0; i < 4; i++) ship.steer(dt / 4, top + view / 2, 0, top, view)
    const now = ship.place
    const seen = (y: number) => y > top - chart.len / 2 && y < top + view + chart.len / 2
    const dx = now.x - last.x
    const dy = now.y - last.y
    const step = Math.hypot(dx, dy)
    if (seen(now.y)) {
      if (onLand(chart, water, now.x, now.y, now.a)) fouls.push(`${Math.round(now.x)},${Math.round(now.y)}`)
      // a longer leap is her coming back into view from beyond the edge
      if (seen(last.y) && step / dt > 0.5 && step < view * 0.9 * dt) {
        const cos = (dx * -Math.sin(now.a) + dy * Math.cos(now.a)) / step
        drift = Math.max(drift, Math.acos(Math.min(1, cos)) * (180 / Math.PI))
      }
    }
    last = now
  }
  return { drift, fouls: [...new Set(fouls)] }
}

/** Seconds until she lies at the place wanted, after the page moved by this share of the window from rest. */
function settle(chart: Chart, view: number, water: (x: number, y: number) => number, share: number) {
  const times: number[] = []
  const dt = 1 / 60
  for (let from = 150; from < chart.end - view * 1.5; from += (chart.end - view * 1.5 - 150) / 12) {
    const ship = createShip(chart, { water, busy: [], solid: [] })
    let top = share < 0 ? from + view * 0.5 : from
    ship.lay(top + view / 2, 1)
    top += share * view
    top = Math.max(0, top)
    const to = top + view / 2
    let last = ship.place
    let done = 0
    for (let f = 1; f <= 600; f++) {
      for (let i = 0; i < 4; i++) ship.steer(dt / 4, to, 0, top, view)
      const now = ship.place
      const moving = Math.hypot(now.x - last.x, now.y - last.y) / dt > view * 0.03
      // within a hull of the place, and no longer visibly under way
      if (moving || Math.abs(now.y - to) > chart.len) done = f + 1
      last = now
    }
    times.push(done * dt)
  }
  times.sort((a, b) => a - b)
  return { median: times[times.length >> 1], worst: times[times.length - 1] }
}

describe.each(seas)('the yacht on the real %s chart', (_, chart, view, water) => {
  it.each(Object.keys(patterns(view)) as (keyof ReturnType<typeof patterns>)[])(
    'sails along her heading and never on land: %s',
    (name) => {
      for (const from of [0, chart.end * 0.35, chart.end * 0.7]) {
        const log = voyage(chart, view, water, patterns(view)[name], from)
        expect(log.fouls).toEqual([])
        expect(log.drift).toBeLessThan(10)
      }
    },
  )

  it.each([
    ['a small correction on', 0.3, 2.8],
    ['a small correction back', -0.3, 2.8],
    ['a big jump on', 2, 1.55],
    ['a big jump back', -2, 1.55],
  ])('settles in time: %s', (__, share, most) => {
    const t = settle(chart, view, water, share)
    expect(t.median).toBeLessThan(most)
  })
})

/* Coming about for a small correction she stays where the visitor sees her: she does not go looking for room far away. */
describe.each(seas)('the yacht on the real %s chart, turning for a small correction', (_, chart, view, water) => {
  it('stays in the window', () => {
    const out: string[] = []
    const dt = 1 / 60
    for (let from = 150; from < chart.end - view * 1.5; from += 12) {
      let top = from + view * 0.3
      // a print lies over the sea beside her, and ends a little way on
      const print: [number, number, number, number] = [0, 0, 100, top + view / 2 + chart.len * 1.5]
      const ship = createShip(chart, { water, busy: [], solid: [print] })
      ship.lay(top + view / 2, 1)
      top -= view * 0.3
      for (let f = 0; f < 300; f++) {
        for (let i = 0; i < 4; i++) ship.steer(dt / 4, top + view / 2, 0, top, view)
        // at least half of her hull: where the channel is too narrow to turn in she has to sail on a little
        if (ship.place.y > top + view + chart.len / 2) {
          out.push(`${from}`)
          break
        }
      }
    }
    expect(out).toEqual([])
  })
})
