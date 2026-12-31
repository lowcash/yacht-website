import { type Chart, PHONE, along, bearing, clamp, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider: a place, a heading and a speed that is never negative. The scroll only says where she is
   wanted. Wanted astern of her, she puts the helm over, comes about in a tight arc and sails back bow first. */

/** the most her rate of turn may change, in radians per second squared */
const TURN_ACCEL = 25

/** left, top, right, bottom in map units */
export type Area = [number, number, number, number]

/** What she can see around her when she has to choose which way to turn, and whether to turn at all. */
export interface Surroundings {
  /** 1 on open water, 0 on land */
  water: (x: number, y: number) => number
  /** everything laid on the map */
  busy: Area[]
  /** what she must not sweep over: the prints and the words */
  solid: Area[]
}

export function createShip(chart: Chart, around: Surroundings, tightTurn: number) {
  const l = chart.len
  let x = 0
  let y = 0
  /** heading in radians, 0 = down the page */
  let a = 0
  /** rate of turn, and speed */
  let w = 0
  let v = 0
  /** 1 down the course, -1 back up */
  let dir = 1
  /** +1 comes about to the left of the window, -1 to the right */
  let side = 1
  /** the circle of this turn, in her tightest ones */
  let wide = 1
  /** heading she is turning to, 0 when under way */
  let turn = 0
  /** slope against the course, and how long she has been wanted astern */
  let lean = 0
  let astern = 0
  let trail: { x: number; y: number; t: number; e: number }[] = []

  /** Puts her on the course under way, with the water behind her already marked. */
  const lay = (at: number, way: 1 | -1) => {
    const here = spot(chart, at)
    x = here.x
    y = at
    a = bearing(chart, at) + (way > 0 ? 0 : Math.PI)
    dir = way
    side = 1
    w = v = turn = lean = astern = 0
    trail = []
    for (let i = 60; i >= 0; i--) {
      const p = along(chart, here.s - way * (i * 0.08 + 0.2) * l)
      trail.push({ x: p.x, y: p.y, t: -9, e: 0 })
    }
  }

  const inside = (areas: Area[], px: number, py: number) =>
    areas.some((r) => px > r[0] && px < r[2] && py > r[1] && py < r[3])

  /** Room to come about on this side: the swing of the hull and the first stretch back to the course are open sea. */
  const room = (way: number) => {
    for (let dx = -0.35; dx <= 1.001; dx += 0.135)
      for (let dy = -0.75; dy <= 1.801; dy += 0.15) {
        const px = x - way * dx * l
        // dir is still the old one: she will sail off the other way
        const py = y - dir * dy * l
        if (px < 0 || px > 100 || around.water(px, py) < 0.5 || inside(around.solid, px, py)) return false
      }
    return true
  }

  /** The side with room and no words; 0 where the channel is too narrow to turn in. */
  const chooseSide = () => {
    const cost = (way: number) => {
      let bad = 0
      for (const dx of [0.3, 0.6, 0.85])
        for (const dy of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const px = x - way * dx * l
          const py = y + dy * l
          if (px < 5 || px > 95) bad += 2
          if (around.water(px, py) < 0.6) bad += 3
          if (inside(around.busy, px, py)) bad += 1
        }
      return bad
    }
    const open = [1, -1].filter(room)
    if (open.length < 2) return open[0] ?? 0
    const left = cost(1)
    const right = cost(-1)
    if (left === right) return x > 50 ? 1 : -1
    return left < right ? 1 : -1
  }

  /** Whether her hull (her picture: 1.06 by 0.35 of her length unit), heading this way at this place, lies on land. */
  const aground = (px: number, py: number, sin = -Math.sin(a), cos = Math.cos(a)) => {
    const k = l * sizeAt(chart, py)
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        const forth = (i / 6) * 1.1 * k
        const across = (j / 4) * 0.38 * k
        const qx = px + sin * forth + cos * across
        const qy = py + cos * forth - sin * across
        if (qx >= 0 && qx <= 100 && around.water(qx, qy) < 0.5) return true
      }
    return false
  }

  /** The shore pushes her off sideways, towards the nearest open water, no further than the given step. */
  const fendOff = (step: number) => {
    if (!aground(x, y)) return
    for (let d = 0.5; d <= 20; d += 0.5)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, -dir],
        [0, dir],
      ])
        if (!aground(x + dx * d, y + dy * d)) {
          x += dx * Math.min(d, step)
          y += dy * Math.min(d, step)
          return
        }
  }

  /** Open water under her whole hull all along a half circle of this radius to this side. */
  const fits = (way: number, r: number) => {
    const fx = -Math.sin(a)
    const fy = Math.cos(a)
    for (let i = 0; i <= 12; i++) {
      const t = (i * Math.PI) / 12
      const px = x + fx * r * Math.sin(t) - way * r * (1 - Math.cos(t))
      const py = y + fy * r * Math.sin(t)
      if (aground(px, py, fx * Math.cos(t) - way * Math.sin(t), fy * Math.cos(t))) return false
    }
    return true
  }

  /** The widest circle that stays off the land, on the side asked for if it will do: how wide, and which way. */
  const circle = (preferred: number) => {
    for (const wide of [2.2, 1.7, 1.25, 0.85, 0.5])
      for (const way of [preferred, -preferred]) if (fits(way, wide * tightTurn * l)) return { way, wide }
    return { way: preferred, wide: 0.2 }
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    /* her fastest, however far the page has run ahead of her */
    const fast = view * 1.2
    // left behind the window's edge: she re-enters from there, already on her way
    if (y > top + view + l * 1.25 && to < y) {
      lay(Math.max(to, top + view + l * 1.2), -1)
      v = fast
    } else if (y < top - l * 1.25 && to > y) {
      lay(Math.min(to, top - l * 1.2), 1)
      v = fast
    }
    // the most she may speed up or brake by, and the fastest she sails
    const aMax = fast * 2
    const here = spot(chart, y)
    const ahead = (spot(chart, to).s - here.s) * dir
    const gap = Math.max(0, ahead)

    // small or passing corrections of the page are not worth a turn: she simply lies still
    astern = ahead < -l * 0.5 ? astern + dt : 0
    const early = turn !== 0 && Math.abs(turn - a) > Math.PI * 0.65
    const wanted = astern > 0.07 && !turn
    // wanted astern she always comes about in a circle, wherever she is: where there is no open room for one (and on a
    // phone, whose channel is narrow) she circles towards the edge of the window, over a print or words if need be
    let way = wanted && chart !== PHONE ? chooseSide() : 0
    const small = wanted && !way
    if (small) way = x > 50 ? -1 : 1
    const found = wanted ? circle(way) : null
    if (found) way = found.way
    if (astern > 0.07 && (way || early)) {
      dir = -dir
      astern = 0
      if (!turn) {
        side = way
        wide = found?.wide ?? 1
        if (dir > 0 && Math.sign(a) !== side) a += side * 2 * Math.PI
        w = 0
      }
      turn = 1e-9
    }

    if (turn) {
      // coming about: helm over, a tight arc as wide as the water allows, helm amidships
      const back = dir > 0 ? 0 : side * Math.PI
      turn = bearing(chart, y) + back || 1e-9
      const most = 4.6 * (1 + 0.7 * clamp(Math.abs(ahead) / view, 0, 1))
      // the helm moves no faster than a hull can take it: the rate of turn changes by a bounded step each frame
      const dw = clamp(
        (clamp((turn - a) * 7.5, -most, most) - w) * (1 - Math.exp(-dt / 0.08)),
        -TURN_ACCEL * dt,
        TURN_ACCEL * dt,
      )
      w += dw
      a += w * dt
      // her speed follows the turn, and never past the speed limit nor faster than she can gather it
      const target = Math.min(Math.abs(w) * tightTurn * l * wide, fast)
      const dv = clamp((target - v) * (1 - Math.exp(-dt / 0.09)), -fast * 2 * dt, fast * 2 * dt)
      v = Math.max(0, v + dv)
      x -= Math.sin(a) * v * dt
      y += Math.cos(a) * v * dt
      if (Math.abs(turn - a) < 0.16) {
        turn = 0
        lean = Math.tan(a - bearing(chart, y) - back)
      }
    } else {
      // under way along the course: a critically damped follower of the place she is wanted. It never accelerates or
      // brakes harder than aMax, and never sails faster than it could stop in the distance left (so she never overshoots).
      const k = 6
      const brake = Math.sqrt(2 * aMax * gap)
      v = clamp(v + clamp(k * k * gap - 2 * k * v, -aMax, aMax) * dt, 0, Math.min(fast, brake))
      const ds = Math.min(gap, v * dt)
      if (gap < 0.01) v = 0
      if (ds > 0) {
        const k = 3 / Math.max(l, v * 0.2)
        const off = x - here.x // off the course, and its change per unit sailed
        const m = lean * -dir
        const b = m + k * off
        const q = Math.exp(-k * ds)
        const p = along(chart, here.s + dir * ds)
        x = p.x + (off + b * ds) * q
        y = p.y
        lean = (b - k * (off + b * ds)) * q * -dir
        a = -Math.atan(p.dx) + Math.atan(lean) + (dir > 0 ? 0 : side * Math.PI)
      }
      w = 0
    }

    // a phone has land only towards the end of its chart
    if (chart !== PHONE || y > 950) fendOff(v * dt * 1.5)

    const stern = { x: x + Math.sin(a) * 0.2 * l, y: y - Math.cos(a) * 0.2 * l }
    const last = trail[trail.length - 1]
    if (Math.hypot(stern.x - last.x, stern.y - last.y) > l * 0.03) {
      trail.push({ ...stern, t: now, e: clamp(v / (l * 1.3), 0, 1) })
      if (trail.length > 400) trail.splice(0, 100)
    }
  }

  /** Her track, from the bow to the oldest foam, in equal steps. */
  const track = (now: number, steps: number) => {
    const hull = l * sizeAt(chart, y)
    const sin = -Math.sin(a)
    const cos = Math.cos(a)
    const out: TrackPoint[] = []
    const step = 4.1 / steps
    const live = clamp(v / (l * 1.3), 0, 1)
    const foam = (t: number, e: number) => 0.45 + 0.55 * e * Math.exp(-(now - t) / 1.8)
    const nose = 0.485 + 0.2
    let i = 0
    for (; i * step < nose; i++) {
      const d = i * step
      out.push({ x: x + sin * (0.485 - d) * hull, y: y + cos * (0.485 - d) * hull, d, f: foam(now, live) })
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
      return { x, y, a }
    },
    get resting() {
      return v < 0.05 && !turn
    },
  }
}
