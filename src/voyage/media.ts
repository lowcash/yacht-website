/** The two questions every part of the page asks. The build renders the page without a window: both are "no" there. */
const query = (q: string): MediaQueryList =>
  typeof window === 'undefined' ? ({ matches: false } as MediaQueryList) : window.matchMedia(q)

/** The same width as the phone block in index.css. */
export const phone = query('(max-width: 700px)')
export const stillness = query('(prefers-reduced-motion: reduce)')
