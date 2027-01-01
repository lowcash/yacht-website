import { type Chart, along, bearing, clamp, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider. The scroll only says where she is wanted; she sails there along the course, which lies in
   open water and bends no tighter than two hull lengths, at an unhurried pace and always bow first. She never races and never
   spins: wanted far away, or astern for good, she fades out and comes back close to the place, already under way. */

/** in hull lengths a second (squared): her cruising speed, and the most she gathers or loses */
const CRUISE = 1.7
const ACCEL = 0.8
const BRAKE = 0.9
/** in hull lengths: further ahead than this is not sailed; how far astern is let pass; how far short she comes back */
const FAR = 6
const SLACK = 0.5
const LEAD = 0.9
/** seconds: astern this long is no passing correction; the page must be this calm for her return; the two fades */
const ASTERN = 0.5
const CALM = 0.25
const FADE_OUT = 0.35
const FADE_IN = 0.6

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
  /** how much of her is to be seen, and whether she is on her way out */
  let seen = 1
  let leaving = false
  let astern = 0
  let calm = 0
  let wanted = 0
  let trail: { x: number; y: number; t: number; e: number }[] = []

  const put = () => {
    const p = along(chart, s)
    pose.x = p.x
    pose.y = p.y
    pose.a = bearing(chart, p.y) + (dir > 0 ? 0 : Math.PI)
  }

  const place = (at: number, way: 1 | -1) => {
    s = at
    dir = way
    v = astern = 0
    put()
    trail = []
    for (let i = 60; i >= 0; i--) {
      const p = along(chart, s - way * (i * 0.08 + 0.2) * l)
      trail.push({ x: p.x, y: p.y, t: -99, e: 0 })
    }
  }

  /** Lies her at this latitude, at rest and in full view. */
  const lay = (y: number, way: 1 | -1) => {
    place(spot(chart, y).s, way)
    wanted = s
    seen = 1
    leaving = false
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    const goal = spot(chart, to).s
    // a page that moves no faster than she sails is one she can go along with
    calm = Math.abs(goal - wanted) < cruise * 1.2 * dt ? calm + dt : 0
    wanted = goal
    const ahead = (goal - s) * dir
    astern = ahead < -l * SLACK ? astern + dt : 0
    const inWindow = pose.y > top - l / 2 && pose.y < top + view + l / 2
    if (ahead > l * FAR || astern > ASTERN || (!inWindow && Math.abs(ahead) > l * SLACK)) leaving = true

    if (leaving) {
      // out of the window there is nothing to fade
      seen = inWindow ? Math.max(0, seen - dt / FADE_OUT) : 0
      if (seen === 0 && calm > CALM) {
        const way = goal >= s ? 1 : -1
        place(goal - way * l * LEAD, way)
        v = Math.min(cruise, approach(l * LEAD, 1.5, l * BRAKE))
        leaving = false
      }
    } else seen = Math.min(1, seen + dt / FADE_IN)

    const gap = (goal - s) * dir
    const target = gap > 0 ? Math.min(cruise, approach(gap, 1.5, l * BRAKE)) : 0
    v = Math.max(0, v + clamp(target - v, -2 * l * BRAKE * dt, l * ACCEL * dt))
    if (v === 0) return
    s += dir * v * dt
    put()

    const stern = { x: pose.x + Math.sin(pose.a) * 0.2 * l, y: pose.y - Math.cos(pose.a) * 0.2 * l }
    const last = trail[trail.length - 1]
    if (Math.hypot(stern.x - last.x, stern.y - last.y) > l * 0.03) {
      trail.push({ ...stern, t: now, e: v / cruise })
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
    const live = v / cruise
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
      return { x: pose.x, y: pose.y, a: pose.a, seen }
    },
    get resting() {
      return v < 0.05 && !leaving && seen === 1
    },
  }
}
