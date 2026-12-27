import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Plugin, defineConfig } from 'vite'

import { buildManifest, fillHead } from './src/lib/constants.ts'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

/** index.html and the web manifest take their texts from src/content.ts. */
const siteContent: Plugin = {
  name: 'site-content',
  transformIndexHtml: { order: 'pre', handler: fillHead },
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'manifest.webmanifest',
      source: JSON.stringify(buildManifest(), null, 2),
    })
  },
}

export default defineConfig({
  plugins: [siteContent, react(), tailwindcss()],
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
