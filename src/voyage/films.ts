import { asset } from '../lib/asset'
import { phone, stillness } from './media'

interface Film {
  el: HTMLElement
  seen: boolean
  video: HTMLVideoElement | null
}

/**
 * Films are loaded well before they are seen and roll from just before their first pixel is on the screen. Only those
 * on the screen run: every one of them decoding at once makes scrolling stutter.
 */
export function startFilms() {
  const stop = new AbortController()
  const { signal } = stop
  const films: Film[] = [...document.querySelectorAll<HTMLElement>('.film[data-film]')].map((el) => ({
    el,
    seen: false,
    video: null,
  }))
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

  const project = () => {
    const off = stillness.matches || document.hidden
    for (const f of films) {
      if (!off && f.seen) f.video?.play().catch(() => {})
      else f.video?.pause()
    }
  }

  const near = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const f = films.find((f) => f.el === e.target)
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
    { rootMargin: '100% 0px' },
  )
  const eye = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const f = films.find((f) => f.el === e.target)
        if (f) f.seen = e.isIntersecting
      }
      project()
    },
    { rootMargin: '10% 0px' },
  )
  // WebKit refuses to start a film that is still wholly off the screen, so ask again once its first pixels are on it.
  const shown = new IntersectionObserver(project)
  const watch = () => {
    for (const f of films) {
      if (!f.video) {
        near.unobserve(f.el)
        near.observe(f.el)
      }
      eye.observe(f.el)
      shown.observe(f.el)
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
    shown.disconnect()
    for (const f of films) f.video?.remove()
  }
}
