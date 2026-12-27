import { describe, expect, it } from 'vitest'

import indexHtml from '../../index.html?raw'
import { content } from '../content'
import { EMAIL_URL, NAV_SECTIONS, PHONE_URL, WHATSAPP_URL, buildManifest, fillHead } from './constants'

const html = fillHead(indexHtml)
const jsonLd = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}')

describe('content reaches every place that needs it', () => {
  it('names every chapter once', () => {
    expect(new Set(NAV_SECTIONS.map((section) => section.id)).size).toBe(NAV_SECTIONS.length)
    expect(NAV_SECTIONS.every((section) => section.label)).toBe(true)
  })

  it('builds the contact links', () => {
    expect(PHONE_URL).toMatch(/^tel:\+\d+$/)
    expect(EMAIL_URL).toBe(`mailto:${content.contacts.email}`)
    expect(new URL(WHATSAPP_URL).searchParams.get('text')).toBe(content.contacts.enquiry)
  })

  it('fills the head of index.html, sharing data included', () => {
    expect(html).not.toMatch(/\{\{\w/)
    expect(html).toContain(`<title>${content.seo.title}</title>`)
    expect(html.split(content.seo.description).length - 1).toBe(4) // description, og, twitter, JSON-LD
  })

  it('describes the same company and services to search engines', () => {
    expect(jsonLd.name).toBe(content.company.name)
    expect(jsonLd.email).toBe(content.contacts.email)
    expect(jsonLd.telephone).toBe(PHONE_URL.slice(4))
    expect(jsonLd.hasOfferCatalog.itemListElement).toHaveLength(4)
    expect(buildManifest().description).toBe(content.seo.description)
  })

  it('refuses an unknown place in index.html', () => {
    expect(() => fillHead('{{nothing}}')).toThrow(/nothing/)
  })
})
