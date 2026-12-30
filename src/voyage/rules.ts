/** The rules above a list's lines end where its longest line of text ends; CSS cannot size a box to wrapped lines. */
export function fitRules() {
  const fit = () => {
    for (const list of document.querySelectorAll<HTMLElement>('.list')) {
      list.style.width = ''
      const range = document.createRange()
      const left = list.getBoundingClientRect().left
      const text = Array.from(list.querySelectorAll('li, b, span'))
        .flatMap((el) => Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE))
        .flatMap((node) => {
          range.selectNodeContents(node)
          return Array.from(range.getClientRects(), (r) => r.right)
        })
      list.style.width = `${Math.ceil(Math.max(...text) - left) + 1}px`
    }
  }
  void document.fonts.ready.then(fit)
  window.addEventListener('resize', fit)
  return () => window.removeEventListener('resize', fit)
}
