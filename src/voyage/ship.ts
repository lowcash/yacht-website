import { type Chart, PHONE, along, bearing, clamp, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider: a place, a heading and a speed that is never negative. The scroll only says where she is
   wanted. Wanted astern of her, she puts the helm over, comes about in a tight arc and sails back bow first. */

/** the most her rate of turn may change, in radians per second squared, and the fastest she turns, in radians a second */
const TURN_ACCEL = 12.5
const TURN_MOST = 2.3
/** her fastest, and the most she speeds up or brakes, in windows a second (squared) */
const FAST = 0.85
const ACCEL = 1.4
/** the way she keeps on while coming about, and the push of the shore on her lying still (and how fast it builds and
    dies), in windows a second (squared) */
const TURN_WAY = 0.15
const SHOVE = 0.3
const SHOVE_RAMP = 0.8

/** The rate to close a distance with: in proportion to it near the end, so she arrives without a step, and further out
    the most that can still be braked away. */
const approach = (gap: number, k: number, brake: number) => Math.sqrt((brake / k) ** 2 + 2 * brake * gap) - brake / k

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
  /** her heading as drawn: it follows `a`, and its rate of turn never jumps */
  let head = 0
  let swing = 0
  /** rate of turn, and speed */
  let w = 0
  let v = 0
  /** the speed at which the shore is pushing her off */
  let shoveX = 0
  let shoveY = 0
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
    head = a
    swing = 0
    dir = way
    side = 1
    w = v = turn = lean = astern = shoveX = shoveY = 0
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
  const aground = (px: number, py: number, sin = -Math.sin(head), cos = Math.cos(head)) => {
    const k = l * sizeAt(chart, py)
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        const forth = (i / 6) * 1.1 * k
        const across = (j / 4) * 0.38 * k
        const qx = px + sin * forth + cos * across
        const qy = py + cos * forth - sin * across
        // past the side of the map the coast at its edge runs on, or sliding off would pass for open water
        if (around.water(qx, qy) < 0.5) return true
      }
    return false
  }

  /** Where the nearest open water is from her, as a unit step; none while she floats free. */
  const offShore = (): [number, number] => {
    if (!aground(x, y)) return [0, 0]
    // sideways if that will do at all: up or down the page works against her way
    for (const ways of [
      [
        [1, 0],
        [-1, 0],
      ],
      [
        [0, -dir],
        [0, dir],
      ],
    ])
      for (let d = 0.5; d <= 20; d += 0.5)
        for (const [dx, dy] of ways)
          // off the map is not open water to make for
          if (x + dx * d >= 0 && x + dx * d <= 100 && !aground(x + dx * d, y + dy * d)) return [dx, dy]
    return [0, 0]
  }

  /** The shore pushes her off sideways: the push builds up and dies away, so she neither starts nor stops with a step. */
  const fendOff = (dt: number, view: number, near: boolean, aside: number) => {
    const [dx, dy] = aside ? [aside, 0] : near ? offShore() : [0, 0]
    const speed = v * 1.5 + view * SHOVE
    const cx = dx * speed - shoveX
    const cy = dy * speed - shoveY
    const most = (view * SHOVE_RAMP + v * 3) * dt
    const part = Math.min(1, most / (Math.hypot(cx, cy) || 1))
    shoveX += cx * part
    shoveY += cy * part
    x += shoveX * dt
    y += shoveY * dt
  }

  /** Her rate of turn a moment later: the helm moves no faster than a hull can take it, and eases off before the new
      heading is reached. */
  const helmOver = (rate: number, error: number, dt: number) => {
    const most = Math.sign(error) * Math.min(TURN_MOST, approach(Math.abs(error), 4, TURN_ACCEL * 0.5))
    return rate + clamp((most - rate) / 0.08, -TURN_ACCEL, TURN_ACCEL) * dt
  }

  /** Her speed a moment later: it eases towards the wanted one, and never changes faster than she can gather it. */
  const throttled = (speed: number, target: number, dt: number, view: number) =>
    Math.max(0, speed + clamp((target - speed) / 0.09, -view * ACCEL, view * ACCEL) * dt)

  /** her speed follows the turn, and she keeps some way on, so she never lies stopped waiting for her bow to swing;
      in a tight place less of it, or the turn could not be tight */
  const turnSpeed = (rate: number, circle: number, view: number) =>
    clamp(Math.abs(rate) * tightTurn * l * circle, view * TURN_WAY * Math.min(1, circle), view * FAST)

  /** Where she is after `run` more of the course, having come to it this far off and at this slope: she eases onto it. */
  const rejoin = (from: number, way: number, off: number, slope: number, run: number, speed: number) => {
    const k = 3 / Math.max(l, speed * 0.2)
    const b = slope * -way + k * off
    const q = Math.exp(-k * run)
    const p = along(chart, from + way * run)
    return { x: p.x + (off + b * run) * q, y: p.y, dx: p.dx, lean: (b - k * (off + b * run)) * q * -way }
  }

  /** Open water under her whole hull all along the turn to this side, sailed as she will really sail it: the helm and
      her way take a while, so it is wider than the circle alone. */
  const fits = (way: number, circle: number, view: number) => {
    let pa = a
    if (dir < 0 && Math.sign(pa) !== way) pa += way * 2 * Math.PI
    // the heading she will turn to, as steer() will see it with the new side and direction
    const to = dir > 0 ? way * Math.PI : 0
    let px = x
    let py = y
    let rate = swing
    let speed = v
    const dt = 1 / 30
    for (let i = 0; i < 180; i++) {
      const error = bearing(chart, py) + to - pa
      if (Math.abs(error) < 0.16) break
      rate = helmOver(rate, error, dt)
      pa += rate * dt
      speed = throttled(speed, turnSpeed(rate, circle, view), dt, view)
      px -= Math.sin(pa) * speed * dt
      py += Math.cos(pa) * speed * dt
      // off the map nothing says land, but a turn out there brings her back across the coast at its edge
      if (px < 0 || px > 100 || aground(px, py, -Math.sin(pa), Math.cos(pa))) return false
    }
    // and on the way back onto the course, which may pass closer to a coast than the turn did
    const here = spot(chart, py)
    const slope = Math.tan(pa - bearing(chart, py) - to)
    for (let run = l / 8; run <= l * 1.5; run += l / 8) {
      const p = rejoin(here.s, -dir, px - here.x, slope, run, speed)
      const heading = -Math.atan(p.dx) + Math.atan(p.lean) + to
      if (aground(p.x, p.y, -Math.sin(heading), Math.cos(heading))) return false
    }
    return true
  }

  /** The widest circle that stays off the land, on the side asked for if it will do: how wide, and which way. Where none
      does from here, `aside` says which way to stand off first, to where one will. */
  const circle = (preferred: number, view: number) => {
    const at = x
    for (const off of [0, -3, 3, -6, 6, -9, 9])
      for (const wide of [2.2, 1.7, 1.25, 0.85, 0.5, 0.2])
        for (const way of [preferred, -preferred]) {
          x = at + off
          const clear = fits(way, wide, view)
          x = at
          if (clear) return { way, wide, aside: Math.sign(off) }
        }
    return { way: preferred, wide: 0.2, aside: 0 }
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    /* her fastest, however far the page has run ahead of her */
    const fast = view * FAST
    const aMax = view * ACCEL
    /** the fastest she may sail with this much of the course still ahead of her, and still stop there */
    const cruise = (gap: number) => Math.min(fast, approach(gap, 2.5, aMax * 0.7))
    // left behind the window's edge: she re-enters from there, already on her way, no faster than she can stop
    const enter = (at: number, way: 1 | -1) => {
      lay(at, way)
      v = cruise(Math.abs(spot(chart, to).s - spot(chart, at).s))
    }
    if (y > top + view + l * 1.25 && to < y) enter(Math.max(to, top + view + l * 1.2), -1)
    else if (y < top - l * 1.25 && to > y) enter(Math.min(to, top - l * 1.2), 1)
    const throttle = (target: number) => {
      v = throttled(v, target, dt, view)
    }
    const here = spot(chart, y)
    const ahead = (spot(chart, to).s - here.s) * dir
    const gap = Math.max(0, ahead)

    // small or passing corrections of the page are not worth a turn: she simply lies still
    astern = ahead < -l * 0.3 ? astern + dt : 0
    const early = turn !== 0 && Math.abs(turn - a) > Math.PI * 0.65
    // helm over only once the way is off her: the circle she has room for is a circle from nearly standing still
    const wanted = astern > 0.07 && !turn && v < view * 0.25
    // wanted astern she always comes about in a circle, wherever she is: where there is no open room for one (and on a
    // phone, whose channel is narrow) she circles towards the edge of the window, over a print or words if need be
    let way = wanted && chart !== PHONE ? chooseSide() : 0
    const small = wanted && !way
    if (small) way = x > 50 ? -1 : 1
    const found = wanted ? circle(way, view) : null
    // no room to come about from here: she stands off first, and puts the helm over once there is
    if (found) way = found.aside ? 0 : found.way
    if (way || (early && astern > 0.07)) {
      dir = -dir
      astern = 0
      if (!turn) {
        side = way
        wide = found?.wide ?? 1
        if (dir > 0 && Math.sign(a) !== side) {
          a += side * 2 * Math.PI
          head += side * 2 * Math.PI
        }
        w = swing
      }
      turn = 1e-9
    }

    if (turn) {
      // coming about: helm over, a tight arc as wide as the water allows, helm amidships
      const back = dir > 0 ? 0 : side * Math.PI
      turn = bearing(chart, y) + back || 1e-9
      w = helmOver(w, turn - a, dt)
      a += w * dt
      throttle(turnSpeed(w, wide, view))
      x -= Math.sin(a) * v * dt
      y += Math.cos(a) * v * dt
      if (Math.abs(turn - a) < 0.16) {
        turn = 0
        lean = Math.tan(a - bearing(chart, y) - back)
      }
    } else {
      // under way along the course: the nearer the place she is wanted, the slower, so she glides onto it; when it
      // moves astern of her she brakes and carries her way, and does not stop dead
      throttle(cruise(gap))
      let ds = v * dt
      if (ds > 0) {
        const off = x - here.x // off the course
        const sail = () => rejoin(here.s, dir, off, lean, ds, v)
        let next = sail()
        // coming back onto the course counts towards her speed too
        const run = Math.hypot(next.x - x, next.y - y)
        if (run > v * dt) {
          ds *= (v * dt) / run
          next = sail()
        }
        x = next.x
        y = next.y
        lean = next.lean
        a = -Math.atan(next.dx) + Math.atan(lean) + (dir > 0 ? 0 : side * Math.PI)
      }
      w = 0
    }

    // a phone has land only towards the end of its chart
    fendOff(dt, view, chart !== PHONE || y > 950, found?.aside ?? 0)

    const helm = Math.sign(a - head) * Math.min(TURN_MOST * 1.15, approach(Math.abs(a - head), 9, TURN_ACCEL * 0.6))
    swing += clamp((helm - swing) / 0.05, -TURN_ACCEL, TURN_ACCEL) * dt
    head += swing * dt

    const stern = { x: x + Math.sin(head) * 0.2 * l, y: y - Math.cos(head) * 0.2 * l }
    const last = trail[trail.length - 1]
    if (Math.hypot(stern.x - last.x, stern.y - last.y) > l * 0.03) {
      trail.push({ ...stern, t: now, e: clamp(v / (l * 1.3), 0, 1) })
      if (trail.length > 400) trail.splice(0, 100)
    }
  }

  /** Her track, from the bow to the oldest foam, in equal steps. */
  const track = (now: number, steps: number) => {
    const hull = l * sizeAt(chart, y)
    const sin = -Math.sin(head)
    const cos = Math.cos(head)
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
      return { x, y, a: head }
    },
    get resting() {
      return (
        v < 0.05 && Math.hypot(shoveX, shoveY) < 0.05 && !turn && Math.abs(a - head) < 0.01 && Math.abs(swing) < 0.05
      )
    },
  }
}
