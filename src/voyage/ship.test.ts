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
