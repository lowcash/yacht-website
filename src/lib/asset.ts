/** Content hash of every file in public/, set by the build (vite.config.ts). Empty in unit tests. */
declare const __ASSETS__: Record<string, string> | undefined

/** The address of a public file with its content hash, so a new release is never served from a browser's cache. */
export function asset(path: string) {
  const hash = typeof __ASSETS__ === 'undefined' ? undefined : __ASSETS__[path]
  return hash ? `${path}?v=${hash}` : path
}
