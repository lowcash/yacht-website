import { describe, expect, it } from 'vitest'

import { PHONE, WIDE, along, spot } from './chart'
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
    const ship = createShip(chart, { water: () => water, busy: [], solid: [] }, 0.3)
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
  ['wide', WIDE, 62.5, 0.3],
  ['phone', PHONE, 216, 0.2],
])('the yacht on the %s map, reversal', (_, chart, view, tight) => {
  it.each([
    // the page turns round every few seconds; then again before she has come about
    ['open sea', 1, 120, 60, 2.2],
    ['channel with land', 0.6, 120, 60, 2.2],
    ['no room', 0, 120, 60, 2.2],
    ['restless page', 1, 27, 13, 2.9],
    ['very restless page', 1, 10, 5, 2.9],
  ])('bounded speed, turn and acceleration: %s', (__, water, scrolling, still, accel) => {
    const ship = createShip(chart, { water: () => water, busy: [], solid: [] }, tight)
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
    const ship = createShip(chart, { water: () => 1, busy: [], solid: [] }, 0.3)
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

/* A shore abeam: she turns her bow away from it and sails off along her heading, never sideways; the push builds up and
   dies away, never with a step. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map, pushed off the shore', (_, chart, view) => {
  it('turns her bow off the shore and sails clear, never sideways', () => {
    let shore = -1
    const ship = createShip(chart, { water: (x) => (x > shore ? 1 : 0), busy: [], solid: [] }, 0.3)
    const dt = 1 / 60
    // towards the end of the chart, where a phone has land too
    const top = chart.end - view
    ship.lay(top + view / 2, 1)
    const from = ship.place
    shore = from.x - chart.len * 0.02
    let last = ship.place
    let speed = 0
    let seen = false
    let turned = 0
    let sideways = 0
    const most = { speed: 0, accel: 0 }
    for (let i = 0; i < 900; i++) {
      for (let j = 0; j < 4; j++) ship.steer(dt / 4, top + view / 2, 0, top, view)
      const now = ship.place
      turned = Math.max(turned, Math.abs(now.a - from.a))
      const dx = now.x - last.x
      const dy = now.y - last.y
      const step = Math.hypot(dx, dy) / dt
      // only what is on screen counts: she comes back into view from beyond its edge in one step
      const unseen = (p: number) => p < top || p > top + view
      if (step > view || unseen(now.y) || unseen(last.y)) {
        last = now
        seen = false
        continue
      }
      // the part of her movement across her heading
      if (step > 1e-6)
        sideways = Math.max(sideways, Math.abs(dx * Math.cos(now.a) + dy * Math.sin(now.a)) / Math.hypot(dx, dy))
      most.speed = Math.max(most.speed, step)
      if (seen) most.accel = Math.max(most.accel, Math.abs(step - speed) / dt)
      seen = true
      speed = step
      last = now
    }
    expect(sideways).toBeLessThan(0.1)
    expect(most.speed).toBeLessThan(view * 0.9)
    expect(most.accel).toBeLessThan(view * 0.85)
    // her bow came round off the shore: the heading turned by more than half a radian
    expect(turned).toBeGreaterThan(0.5)
  })
})

/* A boat moves along her heading: while she is under way, the way she goes and the way she points stay within 10 degrees,
   whatever the page does, on open water, by a channel and with no room at all. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map, sailing along her heading', (_, chart, view) => {
  const rand = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const scenes = (r: () => number) => [
    Array.from({ length: 600 }, (_, i) => (i % 9 === 0 ? view * 0.8 * (r() - 0.5) * 2 : 0)),
    Array.from({ length: 600 }, (_, i) => (i % 4 === 0 ? view * (r() - 0.5) : 0)),
    Array.from({ length: 900 }, () => view * 0.05 * (r() - 0.5)),
    [...Array(200).fill(-view / 80), ...Array(200).fill(view / 80), ...Array(200).fill(0)],
  ]
  it.each([
    ['open sea', 1],
    ['channel with land', 0.6],
    ['no room', 0],
  ])('never drifts more than 10 degrees: %s', (__, water) => {
    const r = rand(7)
    for (const moves of scenes(r)) {
      const ship = createShip(chart, { water: () => water, busy: [], solid: [] }, 0.3)
      const dt = 1 / 60
      let top = chart.end - view
      ship.lay(top + view / 2, 1)
      let last = ship.place
      let worst = 0
      for (const move of moves) {
        top = Math.min(chart.end - view * 0.3, Math.max(0, top + move))
        for (let i = 0; i < 4; i++) ship.steer(dt / 4, top + view / 2, 0, top, view)
        const now = ship.place
        const dx = now.x - last.x
        const dy = now.y - last.y
        const step = Math.hypot(dx, dy)
        // a sailing pace is under a window a second; a longer leap is her coming back into view, out of sight
        if (step / dt > 2 && step / dt < view) {
          const cos = (dx * -Math.sin(now.a) + dy * Math.cos(now.a)) / step
          worst = Math.max(worst, Math.acos(Math.min(1, Math.abs(cos))) * (180 / Math.PI))
        }
        last = now
      }
      expect(worst).toBeLessThan(10)
    }
  })
})
