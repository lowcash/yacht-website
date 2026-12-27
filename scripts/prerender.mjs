import { createElement } from 'react'

import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { renderToString } from 'react-dom/server'
import { build } from 'vite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const distIndex = resolve(root, 'dist/index.html')

async function prerender() {
  // SSR build (same asset hashing/paths as the client build) instead of the dev server,
  // so imported images resolve to their real /assets URLs in the prerendered HTML.
  const ssrOutDir = resolve(root, 'dist-ssr')
  await build({
    root,
    logLevel: 'error',
    build: { ssr: resolve(root, 'src/prerender/StaticApp.tsx'), outDir: ssrOutDir, emptyOutDir: true },
  })

  try {
    const { StaticApp } = await import(pathToFileURL(resolve(ssrOutDir, 'StaticApp.js')).href)

    const appHtml = renderToString(createElement(StaticApp))

    let html = readFileSync(distIndex, 'utf8')

    if (!html.includes('<div id="root"')) {
      throw new Error('dist/index.html is missing #root')
    }

    html = html.replace(/<div id="root"><\/div>/, () => `<div id="root">${appHtml}</div>`)

    writeFileSync(distIndex, html)
    console.log('Prerendered content into dist/index.html')
  } finally {
    rmSync(ssrOutDir, { recursive: true, force: true })
  }
}

prerender().catch((error) => {
  console.error(error)
  process.exit(1)
})
