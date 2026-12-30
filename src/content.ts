/**
 * Everything the site says, in one place: the page, the search and sharing data (index.html, JSON-LD, manifest) and
 * src/lib/constants.ts all read from here. Change a text, a phone number or an address here and nowhere else.
 *
 * - `\u00a0` is a space that never breaks a line (keeps "in Thailand" together). Words with a hyphen stay whole by themselves.
 * - Headlines are lists of lines. A line written as two parts breaks between them on phones.
 * - The two QR codes are pictures. When `whatsapp`, `enquiry` or `line` changes, make new ones: public/img/yacht/qr-*.png.
 * - The large sharing picture is public/og-image.png.
 */

export type Line = string | [string, string]

export const content = {
  company: {
    name: 'Pink Lady Yacht Support Services',
    shortName: 'Pink Lady',
    url: 'https://pinkladyphuket.com',
    location: 'Phuket, Thailand',
    street: '141, 2, Mai Khao, Thalang District, Phuket 83110, Thailand',
    region: 'Phuket',
    country: 'Thailand',
    servedPlaces: ['Phuket', 'Krabi', 'Koh Samui'],
  },

  contacts: {
    phone: '+66 85 190 4836',
    email: 'info@pinkladyphuket.com',
    /** digits only, with the country code */
    whatsapp: '66851904836',
    line: 'https://line.me/ti/p/kc-jsvtMAC',
    /** the message a visitor starts with on WhatsApp */
    enquiry:
      'Hello Pink Lady, I would like to enquire about your services.\nVessel name:\nMarina / location:\nService needed:',
  },

  /** What search engines and link previews show. */
  seo: {
    title: 'Pink Lady Yacht Support Services, Thailand',
    description:
      'Yacht support services across Thailand: marine service, visa assistance, concierge and customs coordination.',
    keywords:
      'yacht support Thailand, yacht services Phuket, port clearance, yacht customs, visa assistance, yacht concierge, Pink Lady',
  },

  bar: {
    home: 'Pink Lady Yacht Support Services, back to top',
    navigation: 'Main',
    openMenu: 'Menu',
    closeMenu: 'Close',
    whyUs: 'Why us',
    contact: 'Contact',
  },

  hero: {
    title: [['Yacht', 'support'], 'services'] as Line[],
    lead: 'Your premier partner for seamless yachting in\u00a0Thailand',
    action: 'Message us on WhatsApp',
    more: 'Scroll to our services',
  },

  marine: {
    menu: 'Marine',
    title: ['Marine', 'service'] as Line[],
    items: [
      'Complete port clearance: arrival, departure, permits',
      'Customs, immigration and harbour\u00a0department formalities',
      'Technical support and shore services for captain and\u00a0crew',
    ],
  },

  customs: {
    menu: 'Customs',
    title: ['Customs', 'consultancy &', 'coordination'] as Line[],
    items: [
      'Expert guidance on importing yacht spare parts and components',
      'Coordination and problem-solving with\u00a0customs authorities',
    ],
  },

  visas: {
    menu: 'Visas',
    title: ['Visa', 'assistance'] as Line[],
    items: [
      'DTV, long-stay, tourist and business visas',
      'Fast-track immigration appointments and extensions',
      'Full legal documentation and certified translations',
    ],
  },

  concierge: {
    menu: 'Concierge',
    title: ['Concierge', '& lifestyle'] as Line[],
    items: [
      'VIP airport transfers and car rental',
      'Fine dining and event coordination',
      'Onboard wellness, Thai massage and private photography',
      'High-end onboard provisioning and floral arrangements',
    ],
  },

  motto: [
    ['“Effortless', 'cruising,'],
    ['exceptional', 'local care.”'],
  ] as Line[],

  why: {
    title: ['We serve yachts', 'across Thailand'] as Line[],
    text: 'Seamless yacht support at\u00a0major marinas and\u00a0ports. With our\u00a0local expertise and trusted network, you\u00a0can focus on enjoying your voyage while we handle the\u00a0rest.',
    reasons: [
      { title: 'Local Thai expertise', text: 'Smooth clearance and\u00a0direct authority liaison' },
      { title: 'End-to-end support', text: 'Marine paperwork, visas and VIP concierge' },
      {
        title: 'Dedicated personal care',
        text: 'Direct, reliable shore support tailored to your vessel’s schedule',
      },
    ],
  },

  contact: {
    title: 'Heading to\u00a0Thailand?',
    text: 'Send us your vessel name, marina and\u00a0arrival dates. We take it from\u00a0there.',
    founder: 'Papimon Sanboot',
    founderRole: 'Founder & Managing Director',
    founderPhoto: 'The founder of Pink Lady in a white uniform shirt, on a boat at sea',
    whatsapp: 'Chat on WhatsApp',
    line: 'Chat on LINE',
    openWhatsapp: 'Open WhatsApp',
    openLine: 'Open LINE',
  },
}
