import { type Line, content } from '../content.ts'

const { company, contacts, seo } = content

/** The chapters of the page in order; each id is the section's anchor and its key in the content file. */
export const SERVICE_IDS = ['marine', 'customs', 'visas', 'concierge'] as const
export type ServiceId = (typeof SERVICE_IDS)[number]

export const NAV_SECTIONS = [
  ...SERVICE_IDS.map((id) => ({ id: id as string, label: content[id].menu })),
  { id: 'why', label: content.bar.whyUs },
  { id: 'contact', label: content.bar.contact },
]
export const SECTION_IDS = NAV_SECTIONS.map((section) => section.id)

export const WHATSAPP_URL = `https://wa.me/${contacts.whatsapp}?text=${encodeURIComponent(contacts.enquiry)}`
export const PHONE_URL = `tel:${contacts.phone.replace(/[^+\d]/g, '')}`
export const EMAIL_URL = `mailto:${contacts.email}`

const plain = (lines: Line[]) => lines.flat().join(' ')

function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${company.url}/#business`,
    name: company.name,
    description: seo.description,
    url: `${company.url}/`,
    image: `${company.url}/og-image.png`,
    telephone: PHONE_URL.replace('tel:', ''),
    email: contacts.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.street,
      addressCountry: company.country,
      addressRegion: company.region,
    },
    areaServed: company.servedPlaces.map((name) => ({ '@type': 'City', name })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: plain(content.hero.title),
      itemListElement: SERVICE_IDS.map((id) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: plain(content[id].title), description: content[id].items.join('; ') },
      })),
    },
  }
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Fills the {{name}} places in index.html (see vite.config.ts). */
export function fillHead(html: string) {
  const values: Record<string, string> = {
    title: escapeHtml(seo.title),
    description: escapeHtml(seo.description),
    keywords: escapeHtml(seo.keywords),
    company: escapeHtml(company.name),
    url: escapeHtml(company.url),
    jsonLd: JSON.stringify(buildOrganizationJsonLd(), null, 2)
      .replace(/\u00a0/g, ' ')
      .replace(/</g, '\\u003c'),
  }
  return html.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    if (!(name in values)) throw new Error(`index.html asks for an unknown value: ${name}`)
    return values[name]
  })
}

export function buildManifest() {
  return {
    name: company.name,
    short_name: company.shortName,
    description: seo.description,
    start_url: '/',
    scope: '/',
    display: 'browser',
    background_color: '#0f2a49',
    theme_color: '#ffffff',
    icons: [
      { src: '/favicon.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
}
