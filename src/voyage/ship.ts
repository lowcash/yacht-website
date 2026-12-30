import { type Chart, along, bearing, clamp, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider: a place, a heading and a speed that is never negative. The scroll only says where she is
   wanted. Wanted astern of her, she puts the helm over, comes about in a tight arc and sails back bow first. */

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
  /** heading she is turning to, 0 when under way */
  let turn = 0
  /** slope against the course, and how long she has been wanted astern */
  let lean = 0
  let astern = 0
  /** turning on the spot, and going astern out of a place too narrow for any turn */
  let pivot = false
  let backing = false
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
    pivot = backing = false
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

  /** Room to turn on the spot: open sea under the circle her hull sweeps, and no print or word in the square round it. */
  const clear = () => {
    const hull = l * sizeAt(chart, y)
    const half = 0.5 * hull
    // to the corners of her picture and a little water round them
    const wide = 0.6 * hull
    if (around.solid.some((r) => x + wide > r[0] && x - wide < r[2] && y + wide > r[1] && y - wide < r[3])) return false
    for (let i = 0; i < 24; i++)
      for (const r of [0.4, 0.7, 1]) {
        const px = x + Math.cos((i * Math.PI) / 12) * r * half
        const py = y + Math.sin((i * Math.PI) / 12) * r * half
        if (around.water(px, py) < 0.5) return false
      }
    return true
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    /* her fastest, however far the page has run ahead of her */
    const fast = view * 1.5
    // left behind the window's edge: she re-enters from there, already on her way
    if (y > top + view + l * 1.25 && to < y) {
      lay(Math.max(to, top + view + l * 1.2), -1)
      v = fast
    } else if (y < top - l * 1.25 && to > y) {
      lay(Math.min(to, top - l * 1.2), 1)
      v = fast
    }
    const here = spot(chart, y)
    const ahead = (spot(chart, to).s - here.s) * dir
    const gap = Math.max(0, ahead)
    const far = Math.max(0, Math.abs(ahead) - view * 0.24) / (view * 0.08)

    // small or passing corrections of the page are not worth a turn: she simply lies still
    astern = ahead < -l * 0.5 ? astern + dt : 0
    const early = turn !== 0 && Math.abs(turn - a) > Math.PI * 0.65
    const wanted = astern > 0.07 && !turn
    let way = wanted ? chooseSide() : 0
    const onTheSpot = wanted && !way && clear()
    if (onTheSpot) way = x > 50 ? 1 : -1
    if (astern > 0.07 && (way || early)) {
      dir = -dir
      astern = 0
      // she was going stern first: that speed must not throw her forward, back into the narrow place
      if (backing) v = 0
      backing = false
      if (!turn) {
        side = way
        pivot = onTheSpot
        if (dir > 0 && Math.sign(a) !== side) a += side * 2 * Math.PI
        w = 0
      }
      turn = 1e-9
    } else if (wanted) backing = true

    if (turn) {
      // coming about: helm over, a tight arc (or on the spot, on the thrusters), helm amidships
      const back = dir > 0 ? 0 : side * Math.PI
      turn = bearing(chart, y) + back || 1e-9
      const most = pivot ? 5.5 : 5.4 * (1 + 0.7 * clamp(Math.abs(ahead) / view, 0, 1))
      w += (clamp((turn - a) * 7.5, -most, most) - w) * (1 - Math.exp(-dt / (pivot ? 0.11 : 0.07)))
      a += w * dt
      v += ((pivot ? 0 : Math.abs(w) * tightTurn * l) - v) * (1 - Math.exp(-dt / 0.09))
      x -= Math.sin(a) * v * dt
      y += Math.cos(a) * v * dt
      if (Math.abs(turn - a) < (pivot ? 0.05 : 0.16)) {
        turn = 0
        lean = Math.tan(a - bearing(chart, y) - back)
      }
    } else {
      // under way along the course, easing back onto it by distance sailed, never past the place she is wanted.
      // Where she cannot turn at all she goes astern instead, slowly, and turns as soon as there is room.
      if (ahead >= 0) backing = false
      const sense = backing ? -dir : dir
      const left = backing ? -ahead : gap
      const want = Math.min((left / 0.16) * (1 + far), backing ? fast * 0.5 : fast)
      v += (want - v) * (1 - Math.exp(-dt / (want > v ? 0.3 : 0.14)))
      const ds = Math.min(left, v * dt, left * (1 - Math.exp((-dt * (1 + far)) / 0.14)))
      if (left < 0.01) v = 0
      if (ds > 0) {
        const k = 3 / Math.max(l, v * 0.2)
        const off = x - here.x // off the course, and its change per unit sailed
        const m = backing ? 0 : lean * -dir
        const b = m + k * off
        const q = Math.exp(-k * ds)
        const p = along(chart, here.s + sense * ds)
        x = p.x + (off + b * ds) * q
        y = p.y
        lean = backing ? lean * q : (b - k * (off + b * ds)) * q * -dir
        v = Math.min(v, (ds / dt) * 1.5)
        a = -Math.atan(p.dx) + Math.atan(lean) + (dir > 0 ? 0 : side * Math.PI)
      }
      w = 0
    }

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

  /** At the top of the page she lies bow down the course, ready for the way ahead. Left bow up, she turns on the spot;
     where her hull has no room for that (a phone), she is simply laid down anew: true, for the picture to fade in. */
  const home = () => {
    if (dir > 0 || turn || v >= 0.05) return false
    if (!clear()) {
      lay(y, 1)
      return true
    }
    dir = 1
    side = Math.sign(a) || 1
    pivot = true
    backing = false
    w = astern = 0
    turn = 1e-9
    return false
  }

  return {
    lay,
    steer,
    home,
    track,
    get place() {
      return { x, y, a }
    },
    get resting() {
      return v < 0.05 && !turn
    },
  }
}
