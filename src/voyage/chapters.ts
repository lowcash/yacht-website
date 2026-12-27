import { clamp } from './chart'
import { phone, stillness } from './media'

const longest = () => Math.max(1, document.documentElement.scrollHeight - innerHeight)

/** The scroll at which a chapter's words stand in the middle of the free window. */
function seat(id: string) {
  if (id === 'top') return 0
  if (id === 'contact') return longest()
  const boxes = [...(document.getElementById(id)?.children ?? [])]
    .map((el) => el.getBoundingClientRect())
    .filter((box) => box.height)
  if (!boxes.length) return null
  const a = Math.min(...boxes.map((box) => box.top)) + scrollY
  const b = Math.max(...boxes.map((box) => box.bottom)) + scrollY
  const bar = document.querySelector<HTMLElement>('.bar')?.offsetHeight ?? 0
  // phones: words low, the place above them
  const middle = phone.matches ? b - innerHeight + 28 : (a + b) / 2 - bar - (innerHeight - bar) / 2
  return clamp(Math.min(middle, a - bar - 20), 0, longest())
}

function go(id: string, smooth = true) {
  const top = seat(id)
  if (top === null) return false
  scrollTo({ top, behavior: smooth && !stillness.matches ? 'smooth' : 'auto' })
  return true
}

/** Which chapter is in view, or null in the hero. */
function current(ids: readonly string[]) {
  const line = scrollY + innerHeight * 0.62
  let now = -1
  ids.forEach((id, i) => {
    const el = document.getElementById(id)
    // on phones the services show their place first and the words lower down
    const late = el && phone.matches && el.classList.contains('service') ? 0.35 * el.offsetHeight : 0
    if (el && el.offsetTop + late <= line) now = i
  })
  if (scrollY >= longest() - 4) now = ids.length - 1
  else if (now === ids.length - 1 && scrollY < longest() - innerHeight * 0.4) now--
  return ids[now] ?? null
}

/** Marks the chapter in view and takes every link to a chapter to its seat. */
export function startChapters(ids: readonly string[], onChapter: (id: string | null) => void) {
  const stop = new AbortController()
  const { signal } = stop
  const mark = () => {
    // the cue at the foot of the first window is only for a page that has not been scrolled
    document.documentElement.classList.toggle('scrolled', scrollY > 24)
    onChapter(current(ids))
  }

  addEventListener('scroll', mark, { passive: true, signal })
  addEventListener('resize', mark, { signal })
  document.addEventListener(
    'click',
    (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
      const id = link?.hash.slice(1)
      if (!id || !go(id)) return
      e.preventDefault()
      history.replaceState(null, '', id === 'top' ? location.pathname : `#${id}`)
      // the next Tab goes on from here
      const section = document.getElementById(id)
      section?.setAttribute('tabindex', '-1')
      section?.focus({ preventScroll: true })
    },
    { signal },
  )

  mark()
  document.fonts.ready.then(() => {
    if (signal.aborted) return
    if (location.hash) go(location.hash.slice(1), false)
    mark()
  })
  return () => stop.abort()
}
