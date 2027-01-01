import { type Chart, along, bearing, clamp, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider. The scroll only says where she is wanted; she sails there along the course, which lies in
   open water and bends no tighter than two hull lengths, always bow first. She hurries a little to keep up, never spins or vanishes: left
   behind, she slides out of the window with the map and comes sailing back in over the same edge. Wanted a little astern,
   she simply lies where she is. */

/** in hull lengths a second (squared): her cruising speed, and the most she gathers or loses */
const CRUISE = 1.7
const ACCEL = 0.8
const BRAKE = 0.9
/** how much of her cruise she adds when left behind, so that an ordinary scroll does not lose her */
const CATCH_UP = 1.5
/** in hull lengths: how far beyond the window's edge she waits to come back in (just out of sight) */
const EDGE = 0.6

/** The rate to close a distance with: in proportion to it near the end, so she arrives without a step, and further out
    the most that can still be braked away. */
const approach = (gap: number, k: number, brake: number) => Math.sqrt((brake / k) ** 2 + 2 * brake * gap) - brake / k

export function createShip(chart: Chart) {
  const l = chart.len
  const cruise = CRUISE * l
  const pose = { x: 0, y: 0, a: 0 }
  /** distance along the course */
  let s = 0
  /** speed */
  let v = 0
  /** 1 down the course, -1 back up */
  let dir: 1 | -1 = 1
  /** how fast the place she is wanted at moves on, evened out */
  let pace = 0
  let wanted = 0
  let trail: { x: number; y: number; t: number; e: number }[] = []

  const put = () => {
    const p = along(chart, s)
    pose.x = p.x
    pose.y = p.y
    pose.a = bearing(chart, p.y) + (dir > 0 ? 0 : Math.PI)
  }

  /** Puts her at this distance, under way at this speed, with the wake such a speed leaves. */
  const place = (at: number, way: 1 | -1, speed: number, now: number) => {
    s = at
    dir = way
    v = speed
    put()
    trail = []
    for (let i = 60; i >= 0; i--) {
      const p = along(chart, s - way * (i * 0.08 + 0.2) * l)
      trail.push({ x: p.x, y: p.y, t: now - (i * 0.08) / CRUISE, e: Math.min(1, speed / cruise) })
    }
  }

  /** Lies her at this latitude, at rest. */
  const lay = (y: number, way: 1 | -1) => {
    place(spot(chart, y).s, way, 0, -99)
    wanted = s
    pace = 0
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    const goal = spot(chart, to).s
    // fallen out of the window: she waits just beyond the edge she left by, bow towards it
    const above = pose.y < top - l * EDGE
    if (above || pose.y > top + view + l * EDGE) {
      const way = above ? 1 : -1
      const edge = spot(chart, above ? top - l * EDGE : top + view + l * EDGE).s
      // only if the place she is wanted at lies that way
      if ((goal - edge) * way > 0)
        place(edge, way, Math.min(cruise, approach((goal - edge) * way, 1.5, l * BRAKE)), now)
    }

    const gap = (goal - s) * dir
    // she goes along with a page that moves on, and hurries when left behind
    pace += (clamp(((goal - wanted) * dir) / dt, -2 * cruise, 2 * cruise) - pace) * Math.min(1, dt / 0.35)
    wanted = goal
    const onward = Math.max(0, pace)
    const press = 1 + CATCH_UP * clamp(onward / cruise + gap / l - 0.5, 0, 1)
    const target = gap > 0 ? Math.min(cruise * press, onward + approach(gap, 1.5, l * BRAKE)) : 0
    v = Math.max(0, v + clamp(target - v, -2 * l * BRAKE * dt, 2.5 * l * ACCEL * dt))
    if (v === 0) return
    s += dir * v * dt
    put()

    const stern = { x: pose.x + Math.sin(pose.a) * 0.2 * l, y: pose.y - Math.cos(pose.a) * 0.2 * l }
    const last = trail[trail.length - 1]
    if (Math.hypot(stern.x - last.x, stern.y - last.y) > l * 0.03) {
      trail.push({ ...stern, t: now, e: Math.min(1, v / cruise) })
      if (trail.length > 400) trail.splice(0, 100)
    }
  }

  /** Her track, from the bow to the oldest foam, in equal steps. Bow wave and wake are as strong as her speed was. */
  const track = (now: number, steps: number) => {
    const { x, y, a } = pose
    const hull = l * sizeAt(chart, y)
    const sin = -Math.sin(a)
    const cos = Math.cos(a)
    const out: TrackPoint[] = []
    const step = 4.1 / steps
    const live = Math.min(1, v / cruise)
    const foam = (t: number, e: number) => e * (0.3 + 0.7 * Math.exp(-(now - t) / 4))
    const nose = 0.485 + 0.2
    let i = 0
    for (; i * step < nose; i++) {
      const d = i * step
      out.push({ x: x + sin * (0.485 - d) * hull, y: y + cos * (0.485 - d) * hull, d, f: live })
    }
    let px = x - sin * 0.2 * hull
    let py = y - cos * 0.2 * hull
    let k = trail.length - 1
    let run = nose
    const length = () => (k >= 0 ? Math.hypot(trail[k].x - px, trail[k].y - py) / hull : 0)
    let seg = length()
    for (; i <= steps; i++) {
      const d = i * step
      while (k >= 0 && run + seg < d) {
        run += seg
        px = trail[k].x
        py = trail[k].y
        k--
        seg = length()
      }
      if (k < 0) {
        out.push({ x: px, y: py, d, f: 0 })
        continue
      }
      const q = trail[k]
      const u = seg ? (d - run) / seg : 0
      out.push({ x: px + (q.x - px) * u, y: py + (q.y - py) * u, d, f: foam(q.t, q.e) })
    }
    return out
  }

  return {
    lay,
    steer,
    track,
    get place() {
      return { x: pose.x, y: pose.y, a: pose.a }
    },
    get resting() {
      return v < 0.05
    },
  }
}
