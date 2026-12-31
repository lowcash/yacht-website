/** The two maps (wide and phone) and the course the yacht sails on them. Unit of every number: 1% of the page width. */

type Point = [down: number, across: number]

export interface Chart {
  /** hull length */
  len: number
  /** the yacht shrinks between these two latitudes: [latitude, scale] */
  size: [Point, Point]
  /** picture of where open water is (white) */
  water: string
  /** height of the map */
  tall: number
  /** first and last latitude of the course */
  start: number
  end: number
  /** the course sampled every STEP: position across, and distance sailed so far */
  x: number[]
  s: number[]
}

interface Spot {
  x: number
  y: number
  dx: number
  s: number
}

const STEP = 0.5

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const ease = (v: number) => {
  const q = clamp(v, 0, 1)
  return q * q * (3 - 2 * q)
}

/** Natural cubic spline: the turn itself changes smoothly, so the helm never jerks. */
function spline(p: Point[]) {
  const n = p.length
  const m: number[] = Array(n).fill(0)
  const c: number[] = [0]
  const d: number[] = [0]
  for (let i = 1; i < n - 1; i++) {
    const h0 = p[i][0] - p[i - 1][0]
    const h1 = p[i + 1][0] - p[i][0]
    const r = 6 * ((p[i + 1][1] - p[i][1]) / h1 - (p[i][1] - p[i - 1][1]) / h0)
    const a = i > 1 ? h0 : 0
    const k = 2 * (h0 + h1) - a * c[i - 1]
    c[i] = h1 / k
    d[i] = (r - a * d[i - 1]) / k
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1]
  return (at: number) => {
    const y = clamp(at, p[0][0], p[n - 1][0])
    let i = 0
    while (i < n - 2 && y > p[i + 1][0]) i++
    const h = p[i + 1][0] - p[i][0]
    const a = (p[i + 1][0] - y) / h
    const b = 1 - a
    return a * p[i][1] + b * p[i + 1][1] + (((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h * h) / 6
  }
}

function draw(map: Pick<Chart, 'len' | 'size' | 'water' | 'tall'>, way: Point[]): Chart {
  const across = spline(way)
  const start = way[0][0]
  const end = way[way.length - 1][0]
  const x: number[] = []
  const s = [0]
  for (let y = start, i = 0; y <= end + 1e-6; y += STEP, i++) {
    x.push(across(y))
    if (i) s.push(s[i - 1] + Math.hypot(STEP, x[i] - x[i - 1]))
  }
  return { ...map, start, end, x, s }
}

/* Always onward, wide turns, clear of every pontoon, jetty, island and frame. Redraw both when the map pictures change. */
// prettier-ignore
export const WIDE = draw(
  { len: 14.5, size: [[292, 1], [366, 0.75]], water: '/img/map/wide-water.png', tall: 458 },
  [[-60, 82], [0, 74], [33, 62], [48, 58.5], [64, 57], [80, 56.5], [93, 58.5], [105, 66.5], [117, 69], [140, 70], [152, 74], [164, 77], [176, 78], [190, 78], [204, 76], [214, 64], [224, 50], [235, 46], [246, 48], [256, 52.5], [265, 55], [276, 55.5], [298, 56.5], [320, 57], [338, 55.3], [350, 51], [360, 47.5], [378, 40.5], [398, 35], [410, 34]],
)
// prettier-ignore
export const PHONE = draw(
  { len: 27, size: [[930, 1], [1110, 0.66]], water: '/img/map/phone-water.png', tall: 1340 },
  [[-90, 74], [40, 77], [100, 86], [155, 88], [222, 90], [300, 90.5], [372, 89.5], [400, 90], [450, 90.5], [530, 91], [640, 90], [695, 87], [745, 89.5], [873, 90.5], [940, 90], [1000, 90], [1085, 90.5], [1108, 87], [1124, 76], [1140, 60.5], [1163, 50], [1186, 48], [1202, 47]],
)

/** Where the course is at latitude y; past the end it runs straight on. */
export function spot(c: Chart, y: number): Spot {
  const n = c.x.length - 1
  const k = (y - c.start) / STEP
  const i = clamp(Math.floor(k), 0, n - 1)
  const f = k - i
  const t = clamp(f, 0, 1)
  const slope = (j: number) => {
    const u = clamp(j + 1, 0, n)
    const l = clamp(j - 1, 0, n)
    return (c.x[u] - c.x[l]) / ((u - l) * STEP)
  }
  return {
    x: c.x[i] + (c.x[i + 1] - c.x[i]) * f,
    y,
    dx: slope(i) * (1 - t) + slope(i + 1) * t,
    s: c.s[i] + (c.s[i + 1] - c.s[i]) * f,
  }
}

/** The point s units along the course. */
export function along(c: Chart, s: number): Spot {
  let a = 0
  let b = c.s.length - 1
  // beyond both ends the exact reverse of spot(), or a ship lying there would creep towards the end
  if (s >= c.s[b]) return spot(c, c.start + STEP * (b + (s - c.s[b]) / (c.s[b] - c.s[b - 1])))
  if (s <= 0) return spot(c, c.start + (STEP * s) / (c.s[1] - c.s[0]))
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (c.s[m] > s) b = m
    else a = m
  }
  return spot(c, c.start + STEP * (a + (s - c.s[a]) / (c.s[b] - c.s[a])))
}

export const sizeAt = (c: Chart, y: number) =>
  c.size[0][1] + (c.size[1][1] - c.size[0][1]) * ease((y - c.size[0][0]) / (c.size[1][0] - c.size[0][0]))

/** Heading on the course: 0 = down the page, clockwise, never wound past half a turn, so she can never spin in circles. */
export const bearing = (c: Chart, y: number) => -Math.atan(spot(c, y).dx)
