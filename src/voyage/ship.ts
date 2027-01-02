import { type Chart, along, bearing, clamp, ease, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider. The scroll only says where she is wanted; she sails there along the course, which lies in
   open water and bends no tighter than two hull lengths, always bow first. She hurries a little to keep up, never spins
   or vanishes: left behind, she slides out of the window with the map and comes sailing back in over the same edge.
   Wanted well astern, she comes about in a small circle on open water beside the course, then eases back onto it.
   Wanted a little astern, she simply lies where she is. */

/** in hull lengths a second (squared): her cruising speed, and the most she gathers or loses */
const CRUISE = 1.7
const ACCEL = 0.8
const BRAKE = 0.9
/** how much of her cruise she adds when left behind, so that an ordinary scroll does not lose her */
const CATCH_UP = 1.5
/** in hull lengths: how far beyond the window's edge she waits to come back in (just out of sight) */
const EDGE = 0.6
/** windows a second: how fast that waiting place goes after a window moving away from it */
const CHASE = 3
/** in hull lengths: the radius of her turn, the speed she turns at and the most she may, and how far astern she must be
    wanted before she turns at all */
const TURN_R = 0.25
const TURN_SPEED = 0.5
const TURN_MOST = 0.5
const TURN_AT = 0.5
/** in hull lengths: how far she sails on while she eases back onto the course after a turn */
const REJOIN = 3
/** how much her offset may bend with the course (the offset times its curvature) while she eases back */
const TURN_BEND = 0.25

type V = { x: number; y: number }
/** the right-hand side of a forward direction */
const right = (f: V): V => ({ x: f.y, y: -f.x })

/** The rate to close a distance with: in proportion to it near the end, so she arrives without a step, and further out
    the most that can still be braked away. */
const approach = (gap: number, k: number, brake: number) => Math.sqrt((brake / k) ** 2 + 2 * brake * gap) - brake / k

/** `open` tells whether a point of the map is open water: she turns only where her hull stays on it all round the turn. */
export function createShip(chart: Chart, open: (x: number, y: number) => boolean = () => true) {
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
  /** sailed since she last lay on the course, and her sideways offset from it when that began */
  let back = REJOIN * l
  let off = 0
  /** where she waits to come back in, beyond the top and the bottom edge of the window */
  let waitTop: number | null = null
  let waitBottom: number | null = null
  /** the circle she is turning on: where it starts, the way she lies from it, and how far round she has gone */
  let turn: { p: V; f: V; sig: 1 | -1; phi: number } | null = null
  let trail: { x: number; y: number; t: number; e: number }[] = []

  /** The course here, sailed in her direction: the point on it, its forward and its right-hand side. */
  const course = () => {
    const p = along(chart, s)
    const b = bearing(chart, p.y)
    const f = { x: -Math.sin(b) * dir, y: Math.cos(b) * dir }
    return { p, f, r: right(f) }
  }

  /** Her place and heading on the circle of a turn, at this angle: it starts on the course, heading along it. */
  const ring = (t: { p: V; f: V; sig: 1 | -1 }, phi: number) => {
    const R = TURN_R * l
    const n = right(t.f)
    // the centre lies to her side, and her start lies on the circle
    const cx = t.p.x + t.sig * R * n.x
    const cy = t.p.y + t.sig * R * n.y
    const ux = -t.sig * n.x
    const uy = -t.sig * n.y
    const c = Math.cos(phi)
    const sn = Math.sin(phi)
    return {
      x: cx + R * (c * ux + sn * t.f.x),
      y: cy + R * (c * uy + sn * t.f.y),
      fx: -sn * ux + c * t.f.x,
      fy: -sn * uy + c * t.f.y,
    }
  }

  /** how fast the course turns, per distance sailed, at this latitude */
  const curvature = (y: number) =>
    ((bearing(chart, y + 0.5) - bearing(chart, y - 0.5)) * Math.cos(bearing(chart, y))) / 1

  /** Where she is, and which way she points: on her turn, or on the course with what is left of her offset. */
  const put = () => {
    if (turn) {
      const q = ring(turn, turn.phi)
      pose.x = q.x
      pose.y = q.y
      pose.a = Math.atan2(-q.fx, q.fy)
      return
    }
    const { p, f, r } = course()
    const len = REJOIN * l
    const q = clamp(back / len, 0, 1)
    // her offset eases to nothing, and her heading follows the way she really moves: along the course, which
    // bends under the offset, and sideways at the slope of the offset
    const lateral = off * (1 - ease(q))
    const slope = (-off * 6 * q * (1 - q)) / len
    const bend = 1 + dir * curvature(p.y) * lateral
    const fx = f.x * bend + slope * r.x
    const fy = f.y * bend + slope * r.y
    const m = Math.hypot(fx, fy)
    pose.x = p.x + lateral * r.x
    pose.y = p.y + lateral * r.y
    pose.a = Math.atan2(-fx / m, fy / m)
  }

  /** Puts her at this distance, under way at this speed, with the wake such a speed leaves. */
  const place = (at: number, way: 1 | -1, speed: number, now: number) => {
    s = at
    dir = way
    v = speed
    turn = null
    back = REJOIN * l
    off = 0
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

  /** Her hull, as the browser test sees it, lies on open water at this place and heading. */
  const hullClear = (x: number, y: number, a: number) => {
    const k = l * sizeAt(chart, y)
    const sin = Math.sin(a)
    const cos = Math.cos(a)
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        // a little wider than her picture, for the slow and fast machines alike
        const forth = (i / 7) * 1.2 * k
        const across = (j / 6) * 0.45 * k * (i > 1 ? 0.5 : 1)
        if (!open(x - sin * forth + cos * across, y + cos * forth + sin * across)) return false
      }
    return true
  }

  /** She comes about on a side where the whole turn and the way back onto the course lie on open water, and ends
      nearer the middle of the page. */
  const begin = (): boolean => {
    const { p, f, r } = course()
    // her offset bends with the course: where the course bends over the way back, the offset would turn too sharply
    for (let y = p.y - REJOIN * l; y <= p.y + REJOIN * l; y += 4)
      if (Math.abs(curvature(y)) * 2 * TURN_R * l > TURN_BEND) return false
    const clear = (sig: 1 | -1) => {
      const t = { p, f, sig, phi: 0 }
      for (let i = 0; i <= 8; i++) {
        const c = ring(t, (i * Math.PI) / 8)
        if (!hullClear(c.x, c.y, Math.atan2(-c.fx, c.fy))) return false
      }
      // the way back: her offset eases to nothing over REJOIN hull lengths, sailed the other way
      const end = ring(t, Math.PI)
      const lateral = -((end.x - p.x) * r.x + (end.y - p.y) * r.y)
      const nd = -dir
      for (let d = 0; d <= REJOIN * l; d += l * 0.25) {
        const c = along(chart, s + nd * d)
        const b = bearing(chart, c.y)
        const fx = -Math.sin(b) * nd
        const fy = Math.cos(b) * nd
        const k = lateral * (1 - ease(d / (REJOIN * l)))
        if (!hullClear(c.x + k * fy, c.y - k * fx, Math.atan2(-fx, fy))) return false
      }
      return true
    }
    const away = (sig: 1 | -1) => Math.abs(ring({ p, f, sig }, Math.PI).x - 50)
    const sides = ([1, -1] as const).filter(clear).sort((a, b) => away(a) - away(b))
    if (!sides.length) return false
    turn = { p, f, sig: sides[0], phi: 0 }
    return true
  }

  /** The turn is done: she lies beside the course, heading the other way, and eases back onto it. */
  const finish = () => {
    const t = turn!
    const end = ring(t, Math.PI)
    dir = dir > 0 ? -1 : 1
    turn = null
    back = 0
    const { p, r } = course()
    off = (end.x - p.x) * r.x + (end.y - p.y) * r.y
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    const goal = spot(chart, to).s
    // she comes about where she is when she is wanted astern, and only then (if she cannot) she waits beyond the edge
    // she left by: fallen out of the window, she sails back in over that edge, bow towards the window
    if (!turn && back >= REJOIN * l && (goal - s) * dir < -TURN_AT * l) begin()
    // the place she waits at beyond an edge goes with the window, but when the window moves away from her it follows
    // no faster than CHASE windows a second, or a fast scroll would drag her along by jumps. It never comes nearer the
    // window than `want`, and left more than a whole window behind, out of all sight, it simply moves there.
    const follow = (wait: number | null, want: number, out: 1 | -1) => {
      const lag = wait === null ? 0 : (wait - want) * out
      return lag > 0 && lag <= view ? want + out * Math.max(0, lag - CHASE * view * dt) : want
    }
    waitTop = follow(waitTop, top - l * EDGE, -1)
    waitBottom = follow(waitBottom, top + view + l * EDGE, 1)
    const above = pose.y < top - l * EDGE
    if (above || pose.y > top + view + l * EDGE) {
      const way = above ? 1 : -1
      // and never astern of where she already is
      const at = spot(chart, above ? Math.max(waitTop, pose.y) : Math.min(waitBottom, pose.y)).s
      // only if the place she is wanted at lies that way. Out of sight there is no turn to watch: she comes in at once
      if ((goal - at) * way > 0) place(at, way, Math.min(cruise, approach((goal - at) * way, 1.5, l * BRAKE)), now)
    }

    const gap = (goal - s) * dir
    // she goes along with a page that moves on, and hurries when left behind
    pace += (clamp(((goal - wanted) * dir) / dt, -2 * cruise, 2 * cruise) - pace) * Math.min(1, dt / 0.35)
    wanted = goal

    if (turn) {
      const target = TURN_SPEED * l
      v = Math.min(TURN_MOST * l, Math.max(0, v + clamp(target - v, -2 * l * BRAKE * dt, 2.5 * l * ACCEL * dt)))
      turn.phi += (v / (TURN_R * l)) * dt
      if (turn.phi >= Math.PI) finish()
    } else {
      const onward = Math.max(0, pace)
      const press = 1 + CATCH_UP * clamp(onward / cruise + gap / l - 0.5, 0, 1)
      const target = gap > 0 ? Math.min(cruise * press, onward + approach(gap, 1.5, l * BRAKE)) : 0
      v = Math.max(0, v + clamp(target - v, -2 * l * BRAKE * dt, 2.5 * l * ACCEL * dt))
      if (v === 0) return
      s += dir * v * dt
      back += v * dt
    }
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
