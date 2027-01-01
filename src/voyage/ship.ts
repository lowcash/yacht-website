import { type Chart, along, bearing, clamp, sizeAt, spot } from './chart'
import type { TrackPoint } from './water'

/* She is a boat, not a slider. The scroll only says where she is wanted; she gets there along the course, which lies in
   open water, and she moves only the way her bow points. Wanted astern of her, she stops, comes about (on the spot or in
   a tight circle, whichever the water has room for) and sails back onto the course bow first. Every turn is tried on the
   chart before she puts the helm over, by the very steps she will then sail. */

/** her fastest, and the most she speeds up or brakes, in windows a second (squared) */
const FAST = 0.85
const ACCEL = 2.15
/** her fastest rate of turn (radians a second), and the shares of its change that her speed and her path may take */
const TURN_MOST = 3.3
const SPEED_TURN = 6
const PATH_TURN = 10
/** in hull lengths: the circle her rate of turn is reckoned on while she turns on the spot, the tightest she rejoins the
    course in, and the circles she may come about in (0 = on the spot) */
const SPOT_RADIUS = 0.2
const JOIN_RADIUS = 0.3
const CIRCLES = [0.5, 0.35, 0.22, 0.12, 0.05, 0]
/** step of the look along a path, map units */
const STEP = 0.3

const TAU = 2 * Math.PI
const wrap = (a: number) => a - Math.round(a / TAU) * TAU

/** The rate to close a distance with: in proportion to it near the end, so she arrives without a step, and further out
    the most that can still be braked away. */
const approach = (gap: number, k: number, brake: number) => Math.sqrt((brake / k) ** 2 + 2 * brake * gap) - brake / k

/** left, top, right, bottom in map units */
export type Area = [number, number, number, number]

/** What she can see around her when she has to choose which way to turn. */
export interface Surroundings {
  /** 1 on open water, 0 on land */
  water: (x: number, y: number) => number
  /** everything laid on the map */
  busy: Area[]
  /** what she must not sweep over: the prints and the words */
  solid: Area[]
}

interface Pose {
  x: number
  y: number
  /** heading in radians, 0 = down the page */
  a: number
  /** curvature of her path: radians of heading per unit she covers */
  k: number
  /** map units she moves ahead per unit covered: less than 1 while she turns more on the spot than along */
  m: number
}

/** A turn under way: which way the heading runs, and the circle it is sailed in. */
interface Turn {
  side: number
  r: number
}

/** A whole manoeuvre tried on the chart: her places every STEP, through the turn and back onto the course. */
type Path = Pose[]

export function createShip(chart: Chart, around: Surroundings) {
  const l = chart.len
  const pose: Pose = { x: 0, y: 0, a: 0, k: 0, m: 1 }
  /** speed along her path */
  let v = 0
  /** 1 down the course, -1 back up */
  let dir = 1
  /** the manoeuvre she is sailing off the course, how far she is along it, and where its turn ends */
  let path: Path | null = null
  let done = 0
  let turned = 0
  /** how far she stood from where the manoeuvre was tried; it fades as she moves ahead */
  let slip = { x: 0, y: 0 }
  /** where along the course she will come about, once she is there */
  let turnAt: { at: number; how: Path } | null = null
  let astern = 0
  /** what is left of the way back once she is on the course: across it, and of heading; both fade as she sails */
  let off = 0
  let twist = 0
  let trail: { x: number; y: number; t: number; e: number }[] = []

  /** heading on the course, going this way */
  const course = (y: number, way: number) => bearing(chart, y) + (way > 0 ? 0 : Math.PI)

  /** curvature of the course at this latitude, going this way */
  const curve = (y: number, way: number) => {
    const here = spot(chart, y)
    const h = 1
    return (way * (bearing(chart, y + h) - bearing(chart, y - h))) / (2 * h * Math.hypot(1, here.dx))
  }

  const put = (at: number, way: number) => {
    const p = along(chart, at)
    pose.x = p.x
    pose.y = p.y
    pose.a = course(p.y, way)
    pose.k = curve(p.y, way)
    pose.m = 1
  }

  /** On along the course. */
  const follow = (at: number, du: number) => {
    const fade = Math.exp(-du / (l * 0.6))
    off *= fade
    twist *= fade
    put(at, dir)
    pose.x += off
    pose.a += twist - dir * Math.atan(off / (l * 0.6))
  }

  /** Puts her on the course under way, with the water behind her already marked. */
  const lay = (at: number, way: 1 | -1) => {
    const s = spot(chart, at).s
    put(s, way)
    dir = way
    v = astern = off = twist = done = 0
    path = turnAt = null
    trail = []
    for (let i = 60; i >= 0; i--) {
      const p = along(chart, s - way * (i * 0.08 + 0.2) * l)
      trail.push({ x: p.x, y: p.y, t: -9, e: 0 })
    }
  }

  /** Off the course: covers `du` more, steering for the course (or, turning, the long way round onto it). */
  const pilot = (p: Pose, way: number, manoeuvre: Turn | null, du: number) => {
    const here = spot(chart, p.y)
    const off = p.x - here.x
    const want = course(p.y, way) + way * Math.atan(off / (l * 0.8))
    let error = wrap(want - p.a)
    let left = manoeuvre
    // the turn is over once the new heading is nearly there: from then on she simply steers
    if (left && Math.abs(error) < 0.4) left = null
    else if (left && Math.sign(error) !== left.side) error += left.side * TAU
    const radius = left ? Math.max(left.r, SPOT_RADIUS * l) : JOIN_RADIUS * l
    const wanted = clamp((left ? 0 : curve(p.y, way)) + error / (radius * 0.55), -1 / radius, 1 / radius)
    const most = du / (radius * radius * 1.8)
    p.k += clamp(wanted - p.k, -most, most)
    const move = left ? left.r / radius : 1
    p.m += clamp(move - p.m, -du / (l * 0.3), du / (l * 0.3))
    const mid = p.a + (p.k * du) / 2
    p.a += p.k * du
    p.x -= Math.sin(mid) * p.m * du
    p.y += Math.cos(mid) * p.m * du
    return left
  }

  const joined = (p: Pose, way: number) =>
    Math.abs(p.x - spot(chart, p.y).x) < 0.3 &&
    Math.abs(wrap(course(p.y, way) - p.a)) < 0.08 &&
    p.m > 0.999 &&
    Math.abs(p.k - curve(p.y, way)) < 0.03

  const inside = (areas: readonly Area[], px: number, py: number) =>
    areas.some((r) => px > r[0] && px < r[2] && py > r[1] && py < r[3])

  /** Whether her hull, a margin wider than her picture, lies clear of land (and of the prints and words). */
  const clear = (p: Pose, margin: number, solid: readonly Area[]) => {
    const k = l * sizeAt(chart, p.y) * margin
    const sin = -Math.sin(p.a)
    const cos = Math.cos(p.a)
    for (let i = -3; i <= 3; i++)
      for (let j = -2; j <= 2; j++) {
        const forth = (i / 7) * (798 / 750) * k
        const across = (j / 6) * (262 / 750) * k * (i > 1 ? 0.5 : 1)
        const qx = p.x + sin * forth + cos * across
        const qy = p.y + cos * forth - sin * across
        // past the side of the map the coast at its edge runs on
        if (around.water(qx, qy) < 0.5 || inside(solid, qx, qy)) return false
      }
    return true
  }

  /** This turn from here and the way back onto the course, if there is open water all along it. */
  const fits = (from: Pose, way: number, manoeuvre: Turn, margin: number, solid: readonly Area[]): Path | null => {
    const p = { ...from, k: manoeuvre.side / Math.max(manoeuvre.r, SPOT_RADIUS * l), m: 0 }
    const sailed: Path = [{ ...p }]
    let left: Turn | null = manoeuvre
    for (let i = 1; i * STEP < l * 9; i++) {
      left = pilot(p, way, left, STEP)
      sailed.push({ ...p })
      const end = !left && joined(p, way)
      if ((end || i % 2 === 0) && (p.x < -3 || p.x > 103 || !clear(p, margin, solid))) return null
      if (end) return sailed
    }
    return null
  }

  /** The side with fewer words and less land to turn towards: +1 is the left of the window. */
  const preferred = () => {
    const cost = (side: number) => {
      let bad = 0
      for (const dx of [0.3, 0.6, 0.85])
        for (const dy of [-0.8, -0.4, 0, 0.4, 0.8]) {
          const px = pose.x - side * dx * l
          const py = pose.y + dy * l
          if (px < 5 || px > 95) bad += 2
          if (around.water(px, py) < 0.6) bad += 3
          if (inside(around.busy, px, py)) bad += 1
        }
      return bad
    }
    const left = cost(1)
    const right = cost(-1)
    if (left === right) return pose.x > 50 ? 1 : -1
    return left < right ? 1 : -1
  }

  /** A turn from this pose to go `way`, clear of land (and of `solid`), with room to spare if there is. */
  const plan = (from: Pose, way: number, solid: readonly Area[]): Path | null => {
    const first = preferred() * -way
    for (const margin of [1.15, 1])
      for (const share of CIRCLES)
        for (const side of [first, -first]) {
          const found = fits(from, way, { side, r: share * l }, margin, solid)
          if (found) return found
        }
    return null
  }

  /** Where to come about: here, or a little further on where there is room; and how. */
  const findTurn = (): { at: number; how: Path } | null => {
    const s = spot(chart, pose.y).s
    // clear of the prints only if that is close by: better over a print than out of sight looking for room
    for (const [solid, reach] of [
      [around.solid, 3],
      [[], 18],
    ] as const) {
      const here = plan(pose, -dir, solid)
      if (here) return { at: s, how: here }
      for (let i = 1; i <= reach; i++) {
        const at = s + (dir * i * l) / 8
        const p = along(chart, at)
        const how = plan({ x: p.x, y: p.y, a: course(p.y, dir), k: 0, m: 1 }, -dir, solid)
        if (how) return { at, how }
      }
    }
    return null
  }

  /** The way round where nothing fits: on the spot, whatever is there. The real chart always has room. */
  const spin = (): Path => {
    const p = { ...pose, k: 1 / (SPOT_RADIUS * l), m: 0 }
    const sailed: Path = [{ ...p }]
    let left: Turn | null = { side: 1, r: 0 }
    for (let i = 1; i * STEP < l * 9 && (left || !joined(p, -dir)); i++) {
      left = pilot(p, -dir, left, STEP)
      sailed.push({ ...p })
    }
    return sailed
  }

  const comeAbout = (how: Path) => {
    slip = { x: pose.x - how[0].x, y: pose.y - how[0].y }
    dir = -dir
    path = how
    // the turn is made where her heading has come round to the course
    turned = how.findIndex((p) => Math.abs(wrap(course(p.y, dir) - p.a)) < 0.4) * STEP
    turnAt = null
    astern = done = v = off = twist = 0
  }

  /** On along the manoeuvre, and back onto the course at its end. */
  const sail = (du: number) => {
    const sailed = path!
    done += du
    const fade = Math.exp((-du * pose.m) / (l * 0.5))
    slip = { x: slip.x * fade, y: slip.y * fade }
    const i = Math.min(sailed.length - 2, Math.floor(done / STEP))
    const f = Math.min(1, done / STEP - i)
    const p = sailed[i]
    const q = sailed[i + 1]
    pose.x = p.x + (q.x - p.x) * f + slip.x
    pose.y = p.y + (q.y - p.y) * f + slip.y
    pose.a = p.a + (q.a - p.a) * f
    pose.k = p.k + (q.k - p.k) * f
    pose.m = p.m + (q.m - p.m) * f
    if (done < (sailed.length - 1) * STEP) return
    path = null
    off = pose.x - spot(chart, pose.y).x
    twist = wrap(pose.a - course(pose.y, dir)) + dir * Math.atan(off / (l * 0.6))
  }

  /** The fastest she may go here for the manoeuvre ahead of her. */
  const forPath = (brake: number, fast: number) => {
    const sailed = path!
    let most = fast
    for (let i = Math.floor(done / STEP); i < sailed.length - 1; i++) {
      const d = Math.max(0, i * STEP - done)
      if (2 * brake * d >= most * most) break
      const p = sailed[i]
      const change = Math.abs(sailed[i + 1].k - p.k) / STEP
      let here = Math.min(TURN_MOST / Math.max(Math.abs(p.k), 1e-6), Math.sqrt(PATH_TURN / Math.max(change, 1e-6)))
      // while she gathers way out of a turn on the spot
      if (p.m < 0.999) here = Math.min(here, Math.sqrt(brake * l * 0.3))
      most = Math.min(most, Math.sqrt(here * here + 2 * brake * d))
    }
    return most
  }

  /** The fastest she may go here for the bends of the course ahead: she slows down before she has to turn. */
  const forBends = (s: number, brake: number, fast: number) => {
    let most = fast
    for (let d = 0; 2 * brake * d < most * most; d += 1) {
      const y = along(chart, s + dir * d).y
      const k = curve(y, dir)
      const change = Math.abs(curve(along(chart, s + dir * (d + 1)).y, dir) - k)
      const here = Math.min(TURN_MOST / Math.max(Math.abs(k), 1e-6), Math.sqrt(PATH_TURN / Math.max(change, 1e-6)))
      most = Math.min(most, Math.sqrt(here * here + 2 * brake * d))
    }
    return most
  }

  const steer = (dt: number, to: number, now: number, top: number, view: number) => {
    const fast = view * FAST
    const brake = view * ACCEL * 0.9
    /** the fastest she may sail with this much of the course still ahead of her, and still stop there */
    const cruise = (gap: number) => Math.min(fast, approach(Math.max(0, gap), 5, brake))
    // left behind the window's edge: she re-enters from there, already on her way, no faster than she can stop
    const enter = (at: number, way: 1 | -1) => {
      lay(at, way)
      const s = spot(chart, at).s
      v = Math.min(cruise(Math.abs(spot(chart, to).s - s)), forBends(s, brake, fast))
    }
    if (pose.y > top + view + l * 1.25 && to < pose.y) enter(Math.max(to, top + view + l * 1.2), -1)
    else if (pose.y < top - l * 1.25 && to > pose.y) enter(Math.min(to, top - l * 1.2), 1)

    const s = spot(chart, pose.y).s
    const ahead = (spot(chart, to).s - s) * dir
    // small or passing corrections of the page are not worth a turn: she simply lies still
    const turning = path !== null && done < turned
    astern = !turning && ahead < -l * 0.3 ? astern + dt : 0
    if (!astern) turnAt = null

    let gap = ahead
    if (astern > 0.07) {
      gap = turnAt ? (turnAt.at - s) * dir : 0
      // the helm goes over once the way is off her
      if (v < 0.4 && gap < 0.4) {
        if (turnAt) comeAbout(turnAt.how)
        else if (path) {
          // still finding her way back: she turns from where she is, or carries on to the course first
          const how = plan(pose, -dir, around.solid) ?? plan(pose, -dir, [])
          if (how) comeAbout(how)
          else gap = l
        } else {
          const found = findTurn()
          if (!found) comeAbout(spin())
          else if (Math.abs(found.at - s) < 0.4) comeAbout(found.how)
          else turnAt = found
        }
      }
    }

    // coming about she carries on until the turn is made, wherever the page has gone meanwhile
    let target = path && done < turned ? fast : cruise(gap)
    target = Math.min(target, path ? forPath(brake, fast) : forBends(s, brake, fast))
    const most = Math.min(view * ACCEL, SPEED_TURN / Math.max(Math.abs(pose.k), 1e-6)) * dt
    v = Math.max(0, v + clamp((target - v) * Math.min(1, dt / 0.09), -most, most))

    const du = v * dt
    if (du > 0) {
      if (path) sail(du)
      else follow(s + dir * du, du)
    }

    const stern = { x: pose.x + Math.sin(pose.a) * 0.2 * l, y: pose.y - Math.cos(pose.a) * 0.2 * l }
    const last = trail[trail.length - 1]
    if (Math.hypot(stern.x - last.x, stern.y - last.y) > l * 0.03) {
      trail.push({ ...stern, t: now, e: clamp((v * pose.m) / (l * 1.3), 0, 1) })
      if (trail.length > 400) trail.splice(0, 100)
    }
  }

  /** Her track, from the bow to the oldest foam, in equal steps. */
  const track = (now: number, steps: number) => {
    const { x, y, a } = pose
    const hull = l * sizeAt(chart, y)
    const sin = -Math.sin(a)
    const cos = Math.cos(a)
    const out: TrackPoint[] = []
    const step = 4.1 / steps
    const live = clamp((v * pose.m) / (l * 1.3), 0, 1)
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
      return { x: pose.x, y: pose.y, a: pose.a }
    },
    get resting() {
      return v < 0.05 && !(path && done < turned) && !astern
    },
  }
}
