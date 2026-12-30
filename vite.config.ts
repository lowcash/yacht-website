import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Plugin, defineConfig } from 'vite'

import { buildManifest, fillHead } from './src/lib/constants.ts'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

const publicDir = path.join(rootDir, 'public')
/** '/img/founder.webp' -> a hash of its bytes, for every file in public/. */
const assets: Record<string, string> = Object.fromEntries(
  readdirSync(publicDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name)
      const hash = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 8)
      return [`/${path.relative(publicDir, file).split(path.sep).join('/')}`, hash]
    })
    .sort(),
)

/** Puts the hash on every public file named in a text (HTML, CSS, the manifest). */
const stamp = (text: string) =>
  Object.entries(assets).reduce(
    (out, [file, hash]) =>
      out.replace(new RegExp(`${file.replaceAll('.', '\\.')}(?=["')\\s])`, 'g'), `${file}?v=${hash}`),
    text,
  )

const versioned: Plugin[] = [
  {
    name: 'versioned-public-css',
    enforce: 'pre',
    transform: (code, id) => (id.endsWith('.css') ? stamp(code) : undefined),
  },
  { name: 'versioned-public-html', transformIndexHtml: { order: 'post', handler: stamp } },
]

/** index.html and the web manifest take their texts from src/content.ts. */
const siteContent: Plugin = {
  name: 'site-content',
  transformIndexHtml: { order: 'pre', handler: fillHead },
  // the dev server has no built file: without this it answers the manifest link with index.html
  configureServer(server) {
    server.middlewares.use('/manifest.webmanifest', (_req, res) => {
      res.setHeader('Content-Type', 'application/manifest+json')
      res.end(stamp(JSON.stringify(buildManifest(), null, 2)))
    })
  },
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'manifest.webmanifest',
      source: stamp(JSON.stringify(buildManifest(), null, 2)),
    })
  },
}

export default defineConfig({
  define: { __ASSETS__: JSON.stringify(assets) },
  plugins: [siteContent, ...versioned, react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
  },
  server: {
    port: 3000,
    open: false,
    host: '0.0.0.0',
  },
})
