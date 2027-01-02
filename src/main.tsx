import { Analytics } from '@vercel/analytics/react'
import { createRoot, hydrateRoot } from 'react-dom/client'

import App from './App.tsx'
import './index.css'
import './placeholders.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element #root not found')
}

const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
const shouldRenderAnalytics = import.meta.env.PROD && !isLocalHost

const page = (
  <>
    <App />
    {shouldRenderAnalytics ? <Analytics /> : null}
  </>
)

// The build writes the finished page into #root (scripts/prerender.mjs); the dev server leaves it empty.
if (rootElement.hasChildNodes()) hydrateRoot(rootElement, page)
else createRoot(rootElement).render(page)
