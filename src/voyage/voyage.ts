import { asset } from '../lib/asset'
import { type Chart, PHONE, WIDE, bearing, clamp, ease, sizeAt, spot } from './chart'
import { phone, stillness } from './media'
import { type Area, type Surroundings, createShip } from './ship'
import { type Print, createWater } from './water'

/** Where she lies in the first window, in map units (the same places are in index.css for the page before scripts). */
const firstBerth = (chart: Chart) => (chart === PHONE ? 130 : 33)

const degrees = (a: number) => (a * 180) / Math.PI

function all(selector: string) {
  return [...document.querySelectorAll<HTMLElement>(selector)]
    .map((el) => el.getBoundingClientRect())
    .filter((box) => box.width)
}

/**
 * The yacht sails down the map as the page scrolls. Works on the markup of <Sea /> and <Fleet />.
 * With reduced motion nothing follows the scroll: she is simply there, at the start and at anchor.
 */
export function startVoyage(fleet: HTMLElement) {
  const root = document.documentElement
  const canvas = fleet.querySelector<HTMLCanvasElement>('canvas')
  const boat = fleet.querySelector<HTMLElement>('.boat')
  const shade = fleet.querySelector<HTMLElement>('.shade')
  if (!canvas || !boat || !shade) return () => {}

  const stop = new AbortController()
  const { signal } = stop
  let water: ReturnType<typeof createWater> = null
  let chart = WIDE
  /** window height and the map unit in pixels, and the longest scroll */
  let height = 0
  let unit = 0
  let max = 1
  /** from this scroll on there is no map left in the window */
  let cover = 0
  let dry: Print[] = []
  const around: Surroundings = { water: () => 1, busy: [], solid: [] }
  let ship = createShip(chart, around, 0.3)
  let last = 0
  let drawn = 0
  let seen = -1
  let run = 0

  const pose = (hull: HTMLElement, under: HTMLElement, x: number, y: number, a: number, top: number) => {
    const k = sizeAt(chart, y)
    const l = chart.len * unit * k
    const put = (el: HTMLElement, left: number, down: number) => {
      el.style.transform = `translate3d(${left.toFixed(2)}px,${down.toFixed(2)}px,0) translate(-50%,-50%) rotate(${degrees(a).toFixed(2)}deg) scale(${k.toFixed(4)})`
    }
    put(hull, x * unit, (y - top) * unit)
    put(under, x * unit - l * 0.075, (y - top) * unit + l * 0.05)
  }

  /** Scroll to latitude: she keeps her place in the window, and drops anchor before the film covers the chart. */
  const goal = (scroll: number) => {
    const first = Math.min(firstBerth(chart) * unit, height * 0.7)
    const raw = (scroll + first + (height * 0.5 - first) * ease(scroll / (1.2 * height))) / unit
    // towards the end she is wanted higher in the window: on the way back up she weighs anchor at once
    const view = height / unit
    const y = raw - view * 0.3 * ease((raw - (chart.end - view)) / view)
    const over = chart.end - y // the last hull length is taken gently
    return clamp(over > chart.len ? y : chart.end - chart.len * Math.exp(over / chart.len - 1), chart.start, chart.end)
  }

  const frame = (now: number) => {
    run = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016
    const scroll = clamp(scrollY, 0, max)
    const time = (now / 1000) % 4000
    const top = scroll / unit
    const view = height / unit
    last = now
    for (let i = 0; i < 4; i++) ship.steer(dt / 4, goal(scroll), time, top, view)
    if (scroll < 8 && ship.home())
      for (const el of [boat, shade])
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' })
    if (ship.resting && scroll === seen && now - drawn < 32) return // resting water needs no more than 30 pictures a second
    drawn = now
    seen = scroll
    const { x, y, a } = ship.place
    pose(boat, shade, x, y, a + Math.sin(time * 0.8) * 0.006, top)
    const covered = scroll >= cover
    canvas.style.visibility = covered ? 'hidden' : ''
    if (!covered)
      water?.draw({
        chart,
        unit,
        view,
        top,
        time,
        track: (steps) => ship.track(time, steps),
        hull: chart.len * sizeAt(chart, y),
        go: 1 - ease((y - (chart.end - chart.len * 1.1)) / (chart.len * 1.05)),
        dry,
      })
  }

  const halt = () => {
    cancelAnimationFrame(run)
    run = 0
  }
  const cast = () => {
    if (stillness.matches || run || document.hidden) return
    last = performance.now()
    run = requestAnimationFrame(frame)
  }

  /** One picture says where open water is: for the light on it, and for the ship's choice of a turn. */
  let charted: Chart | null = null
  const readWater = () => {
    if (charted === chart) return
    const asked = (charted = chart)
    around.water = () => 1
    water?.dropMask()
    const image = new Image()
    image.onload = () => {
      if (charted !== asked || signal.aborted) return
      water?.setMask(image)
      const w = image.width
      const h = image.height
      const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d')
      if (!ctx) return
      ctx.drawImage(image, 0, 0)
      const px = ctx.getImageData(0, 0, w, h).data
      around.water = (x, y) =>
        px[4 * (clamp(Math.round((y / asked.tall) * h), 0, h - 1) * w + clamp(Math.round((x / 100) * w), 0, w - 1))] /
        255
    }
    image.src = asset(asked.water)
  }

  const setup = () => {
    halt()
    const sail = !stillness.matches
    chart = phone.matches ? PHONE : WIDE
    root.classList.toggle('sail', sail)
    const width = root.clientWidth
    unit = width / 100
    root.style.setProperty('--len', `${chart.len * unit}px`)
    root.style.setProperty('--u', `${unit}px`)
    height = sail ? fleet.offsetHeight : innerHeight
    max = Math.max(1, root.scrollHeight - innerHeight)
    seen = -1
    for (const el of fleet.querySelectorAll('.moored')) el.remove()

    if (!sail) {
      const y = firstBerth(chart)
      pose(boat, shade, spot(chart, y).x, y, bearing(chart, y), 0)
      const under = shade.cloneNode() as HTMLElement
      const hull = boat.cloneNode() as HTMLElement
      under.classList.add('moored')
      hull.classList.add('moored')
      fleet.append(under, hull)
      pose(hull, under, spot(chart, chart.end).x, chart.end, bearing(chart, chart.end), 0)
      return
    }

    if (!water) {
      try {
        water = createWater(canvas)
      } catch {
        water = null
      }
      canvas.classList.toggle('dry', !water)
      charted = null
    }
    readWater()
    const onMap = (b: DOMRect): Area => [
      b.left / unit,
      (b.top + scrollY) / unit,
      b.right / unit,
      (b.bottom + scrollY) / unit,
    ]
    around.busy = all('.scene > *').map(onMap)
    around.solid = all('.film, .start .btn, .start .lead, .scene > :not(.start, .cue)').map(onMap)
    // no light on the water where a print lies on it
    dry = all('.film, .start .btn').map((b) => [b.left, b.top + scrollY, b.width, b.height])
    cover = (document.getElementById('contact')?.offsetTop ?? max) + 10 * unit
    water?.size(
      width,
      height,
      phone.matches ? Math.min(devicePixelRatio, 1.5) : Math.min(devicePixelRatio, 1.25) * Math.min(1, 1700 / width),
    )
    ship = createShip(chart, around, chart === PHONE ? 0.2 : 0.3)
    ship.lay(goal(clamp(scrollY, 0, max)), 1)
    cast()
  }

  document.addEventListener('visibilitychange', () => (document.hidden ? halt() : cast()), { signal })
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      water = null
    },
    { signal },
  )
  let size = [innerWidth, innerHeight]
  addEventListener(
    'resize',
    () => {
      // a phone's address bar sliding away is not a new layout
      if (matchMedia('(pointer: coarse)').matches && innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 160) {
        max = Math.max(1, root.scrollHeight - innerHeight)
        return
      }
      size = [innerWidth, innerHeight]
      setup()
    },
    { signal },
  )
  stillness.addEventListener('change', setup, { signal })

  setup()
  document.fonts.ready.then(() => {
    if (!signal.aborted) setup()
  })

  return () => {
    stop.abort()
    halt()
  }
}
