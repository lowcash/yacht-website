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

/* Lying still with her hull over the shore, she is pushed off: the push builds up and dies away, never with a step. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map, pushed off the shore', (_, chart, view) => {
  it('ramps the push up and down and comes to rest', () => {
    let shore = -1
    const ship = createShip(chart, { water: (x) => (x > shore ? 1 : 0), busy: [], solid: [] }, 0.3)
    const dt = 1 / 60
    // towards the end of the chart, where a phone has land too
    const top = chart.end - view
    ship.lay(top + view / 2, 1)
    const from = ship.place.x
    shore = from - chart.len * 0.02
    let last = ship.place
    let speed = 0
    const most = { speed: 0, accel: 0 }
    for (let i = 0; i < 600; i++) {
      for (let j = 0; j < 4; j++) ship.steer(dt / 4, top + view / 2, 0, top, view)
      const now = Math.hypot(ship.place.x - last.x, ship.place.y - last.y) / dt
      most.speed = Math.max(most.speed, now)
      most.accel = Math.max(most.accel, Math.abs(now - speed) / dt)
      speed = now
      last = ship.place
    }
    expect(ship.place.x).toBeGreaterThan(from)
    expect(most.speed).toBeLessThan(view * 0.32)
    expect(most.accel).toBeLessThan(view * 0.85)
    expect(speed).toBe(0)
    expect(ship.resting).toBe(true)
  })
})
