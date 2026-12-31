import { describe, expect, it } from 'vitest'

import { PHONE, WIDE } from './chart'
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
    expect(most).toBeLessThan(view * 1.6 * dt)
    expect(late).toBeLessThan(chart.len)
  })
})

/* A reversal is a turn, not a spring: her speed and its change per frame stay within what a hull can do. */
describe.each([
  ['wide', WIDE, 62.5],
  ['phone', PHONE, 216],
])('the yacht on the %s map, reversal', (_, chart, view) => {
  it.each([
    ['open sea', 1],
    ['channel with land', 0.6],
  ])('bounded speed and acceleration: %s', (__, water) => {
    const ship = createShip(chart, { water: () => water, busy: [], solid: [] }, 0.3)
    const dt = 1 / 60
    let top = chart.end - view
    ship.lay(top + view / 2, 1)
    // the page turns round again and again: she has to come about each time
    const moves = [
      ...Array(120).fill(-view / 60),
      ...Array(60).fill(0),
      ...Array(120).fill(view / 60),
      ...Array(60).fill(0),
      ...Array(120).fill(-view / 60),
      ...Array(60).fill(0),
      ...Array(120).fill(view / 60),
    ]
    let last = ship.place
    let lastSpeed = 0
    let topSpeed = 0
    let topAccel = 0
    for (const move of moves) {
      top = Math.min(chart.end - view * 0.3, Math.max(0, top + move))
      const to = top + view / 2
      for (let i = 0; i < 4; i++) ship.steer(dt / 4, to, 0, top, view)
      const now = ship.place
      // her hull on screen: she is only re-entered from beyond the window's edge, out of sight
      const seen = (y: number) => y > top - chart.len / 2 && y < top + view + chart.len / 2
      const speed = Math.hypot(now.x - last.x, now.y - last.y) / dt
      if (seen(now.y) && seen(last.y)) {
        topSpeed = Math.max(topSpeed, speed)
        topAccel = Math.max(topAccel, Math.abs(speed - lastSpeed) / dt)
      }
      lastSpeed = speed
      last = now
    }
    // the speed limit of the steering, and an acceleration no faster than she can bear
    expect(topSpeed).toBeLessThan(view * 1.6)
    expect(topAccel).toBeLessThan(view * 3.5)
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
    for (let i = 0; i < 900; i++) {
      for (let j = 0; j < 4; j++) ship.steer(dt / 4, to, 0, top, view)
      furthest = Math.max(furthest, ship.place.y - to)
    }
    expect(furthest).toBeLessThan(0.5)
    expect(Math.abs(ship.place.y - to)).toBeLessThan(chart.len * 0.2)
    expect(ship.resting).toBe(true)
  })
})
