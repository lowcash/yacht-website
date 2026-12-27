import { asset } from '../lib/asset'
import { phone, stillness } from './media'

interface Film {
  el: HTMLElement
  seen: number
  video: HTMLVideoElement | null
}

/** Films are loaded shortly before they are seen, and only the one most in view plays. The still stays otherwise. */
export function startFilms() {
  const stop = new AbortController()
  const { signal } = stop
  const films: Film[] = [...document.querySelectorAll<HTMLElement>('.film[data-film]')].map((el) => ({
    el,
    seen: 0,
    video: null,
  }))
  const filmOf = (e: IntersectionObserverEntry) => films.find((f) => f.el === e.target)
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

  const project = () => {
    const share = (f: Film) => f.el.offsetHeight * f.seen
    const lead =
      stillness.matches || document.hidden
        ? undefined
        : films.filter((f) => f.seen > 0.3 && f.video).sort((a, b) => share(b) - share(a))[0]
    for (const f of films) {
      if (f === lead) f.video?.play().catch(() => {})
      else f.video?.pause()
    }
  }

  const near = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const f = filmOf(e)
        if (!f || !e.isIntersecting || f.video || stillness.matches || saveData) continue
        const video = document.createElement('video')
        video.muted = video.loop = video.playsInline = true
        video.preload = 'auto'
        video.tabIndex = -1
        video.src = asset(`/video/${(phone.matches && f.el.dataset.small) || f.el.dataset.film}.mp4`)
        video.addEventListener('playing', () => video.classList.add('on'), { once: true })
        f.video = video
        f.el.querySelector('.view')?.append(video)
        near.unobserve(f.el)
        project()
      }
    },
    { rootMargin: '60% 0px' },
  )
  const eye = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const f = filmOf(e)
        if (f) f.seen = e.isIntersecting ? e.intersectionRatio : 0
      }
      project()
    },
    { threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1] },
  )
  const watch = () => {
    for (const f of films) {
      if (!f.video) {
        near.unobserve(f.el)
        near.observe(f.el)
      }
      eye.observe(f.el)
    }
  }
  watch()
  document.addEventListener('visibilitychange', project, { signal })
  stillness.addEventListener(
    'change',
    () => {
      watch()
      project()
    },
    { signal },
  )

  return () => {
    stop.abort()
    near.disconnect()
    eye.disconnect()
    for (const f of films) f.video?.remove()
  }
}
