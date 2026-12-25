import { useEffect, useRef, useState } from 'react'

import './index.css'

const CONTACT_EMAIL = 'info@pinkladyphuket.com'

const whatsappUrl = (service = '') =>
  `https://wa.me/66851904836?text=${encodeURIComponent(
    `Hello Pink Lady, I would like to enquire about your services.\nVessel name:\nMarina / location:\nService needed:${service && ` ${service}`}`,
  )}`

const SERVICE_CARDS = [
  {
    name: 'Marine service',
    title: ['Marine', 'service'],
    image: '/img/yacht/svc-marine.webp',
    size: [900, 962],
    focus: '22% 60%',
    items: [
      'Complete port clearance: arrival, departure, permits',
      'Customs, immigration and\u00a0harbour department formalities',
      'Technical support and\u00a0shore services for captain and\u00a0crew',
    ],
  },
  {
    name: 'Visa assistance',
    title: ['Visa', 'assistance'],
    image: '/img/yacht/svc-visa.webp',
    size: [800, 923],
    focus: '30% 50%',
    items: [
      'DTV, long-stay, tourist and\u00a0business visas',
      'Fast-track immigration appointments and\u00a0extensions',
      'Full legal documentation and\u00a0certified translations',
    ],
  },
  {
    name: 'Concierge and lifestyle',
    title: ['Concierge', '& lifestyle'],
    image: '/img/yacht/svc-concierge.webp',
    size: [960, 1080],
    focus: '40% 40%',
    items: [
      'VIP airport transfers and\u00a0car rental',
      'Fine dining, event coordination and\u00a0island tours',
      'Onboard wellness, Thai massage and\u00a0private photography',
      'High-end onboard provisioning and\u00a0floral arrangements',
    ],
  },
  {
    name: 'Customs consultancy and coordination',
    title: ['Customs consultancy', '& coordination'],
    image: '/img/yacht/svc-customs.webp',
    size: [960, 1080],
    focus: '50% 50%',
    items: [
      'Expert guidance on\u00a0importing yacht spare parts and\u00a0components',
      'Coordination and\u00a0problem-solving with\u00a0customs authorities',
    ],
  },
]

const NAV_TARGETS = ['services', 'why', 'contact'] as const
/** A section is marked once its top has moved above this share of the viewport height. */
const NAV_LINE = 0.5

/** The navbar target in view: the last section past the line, or the last one at the end of the page. */
function activeNavTarget(): (typeof NAV_TARGETS)[number] | null {
  const { scrollY, innerHeight } = window
  if (scrollY <= 8) return null
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) return NAV_TARGETS[NAV_TARGETS.length - 1]

  let current: (typeof NAV_TARGETS)[number] | null = null
  for (const id of NAV_TARGETS) {
    const section = document.getElementById(id)
    if (section && section.getBoundingClientRect().top <= innerHeight * NAV_LINE) current = id
  }
  return current
}

export default function App() {
  const film = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [solid, setSolid] = useState(false)
  const [active, setActive] = useState<(typeof NAV_TARGETS)[number] | null>(null)

  useEffect(() => {
    // Started from here, not by the autoplay attribute, so reduced motion never sees a frame move
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      film.current?.play().catch(() => {})
    }
    const paint = () => {
      setSolid(window.scrollY > 8)
      setActive(activeNavTarget())
    }
    paint()
    window.addEventListener('scroll', paint, { passive: true })
    window.addEventListener('resize', paint)
    return () => {
      window.removeEventListener('scroll', paint)
      window.removeEventListener('resize', paint)
    }
  }, [])

  const toggleFilm = () => {
    const video = film.current
    if (!video) return
    if (video.paused) video.play().catch(() => {})
    else video.pause()
  }

  return (
    <>
      <header className={solid ? 'bar solid' : 'bar'}>
        <a className='logo' href='#top' aria-label='Pink Lady Yacht Support Services, back to top'>
          <img src='/img/yacht/logo.webp' alt='' width={72} height={72} />
        </a>
        <nav className='nav' aria-label='Main'>
          <a href='#services' aria-current={active === 'services' ? 'location' : undefined}>
            <span>Services</span>
          </a>
          <a className='wide' href='#why' aria-current={active === 'why' ? 'location' : undefined}>
            <span>Why us</span>
          </a>
          <a href='#contact' aria-current={active === 'contact' ? 'location' : undefined}>
            <span>Contact</span>
          </a>
        </nav>
      </header>

      <main id='top'>
        <section className='hero' aria-label='Pink Lady Yacht Support Services'>
          <video
            ref={film}
            poster='/poster.webp'
            muted
            loop
            playsInline
            aria-hidden='true'
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          >
            <source src='/video/hero-720.mp4' type='video/mp4' media='(max-width: 760px)' />
            <source src='/video/hero-1080.webm' type='video/webm' />
            <source src='/video/hero-1080.mp4' type='video/mp4' />
          </video>
          <div className='hero-copy'>
            <h1>Yacht support services</h1>
            <div className='hero-row'>
              <p className='tagline'>Your premier partner for seamless yachting in&nbsp;Thailand</p>
              <a className='btn' href={whatsappUrl()}>
                <span>Message us on WhatsApp</span>
              </a>
            </div>
          </div>
          <button className='film' type='button' aria-label={playing ? 'Pause film' : 'Play film'} onClick={toggleFilm}>
            <svg viewBox='0 0 16 16' aria-hidden='true'>
              <path d={playing ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z'} />
            </svg>
          </button>
        </section>

        <section className='services' id='services'>
          <div className='head'>
            <h2>Dedicated support for all your yacht needs</h2>
            <p className='lead'>Choose a service to ask about it on WhatsApp.</p>
          </div>
          <div className='folds'>
            {SERVICE_CARDS.map((card) => (
              <a className='fold' key={card.name} href={whatsappUrl(card.name)}>
                <figure>
                  <img
                    src={card.image}
                    alt=''
                    width={card.size[0]}
                    height={card.size[1]}
                    loading='lazy'
                    decoding='async'
                    style={{ objectPosition: card.focus }}
                  />
                </figure>
                <h3>
                  {card.title[0]} <br />
                  {card.title[1]}
                </h3>
                <ul>
                  {card.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className='act'>Ask on WhatsApp</p>
              </a>
            ))}
          </div>
        </section>

        <section className='about' id='why'>
          <figure>
            <img
              src='/img/yacht/coverage.webp'
              alt='Yachts at anchor on deep turquoise water, seen from above'
              width={1100}
              height={1127}
              loading='lazy'
              decoding='async'
            />
          </figure>
          <div className='about-copy'>
            <h2>We serve yachts across Thailand</h2>
            <p className='lead'>
              Seamless yacht support at&nbsp;major marinas and&nbsp;ports. With our local expertise and&nbsp;trusted
              network, you&nbsp;can focus on&nbsp;enjoying your voyage while we handle the rest.
            </p>
            <div className='why'>
              <h3>Why choose us?</h3>
              <ul>
                <li>
                  <b>Local Thai expertise</b>
                  <span>Smooth clearance and&nbsp;direct authority liaison</span>
                </li>
                <li>
                  <b>End-to-end support</b>
                  <span>Marine paperwork, visas and&nbsp;VIP concierge</span>
                </li>
                <li>
                  <b>Dedicated personal care</b>
                  <span>Direct, reliable shore support tailored to your vessel&rsquo;s schedule</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className='contact' id='contact'>
        <h2>Connect with us</h2>
        <div className='ways'>
          <a className='way' href={whatsappUrl()}>
            <div>
              <h3>WhatsApp</h3>
              <p className='act'>Open chat</p>
            </div>
            <img
              className='qr'
              src='/img/yacht/qr-whatsapp.png'
              alt='WhatsApp QR code'
              width={168}
              height={168}
              loading='lazy'
            />
          </a>
          <a className='way' href='https://line.me/ti/p/kc-jsvtMAC'>
            <div>
              <h3>LINE</h3>
              <p className='act'>Open chat</p>
            </div>
            <img
              className='qr'
              src='/img/yacht/qr-line.png'
              alt='LINE QR code'
              width={168}
              height={168}
              loading='lazy'
            />
          </a>
          <a className='way' href='tel:+66851904836'>
            <div>
              <h3>Phone</h3>
              <p className='act'>+66 85 190 4836</p>
            </div>
          </a>
          <a className='way' href={`mailto:${CONTACT_EMAIL}`}>
            <div>
              <h3>Email</h3>
              <p className='act'>{CONTACT_EMAIL}</p>
            </div>
          </a>
        </div>
        <div className='foot'>
          <img src='/img/yacht/logo.webp' alt='Pink Lady' width={128} height={128} loading='lazy' />
          <p>&ldquo;Effortless cruising, exceptional local care.&rdquo;</p>
          <a className='site' href='https://pinkladyphuket.com' rel='noopener'>
            pinkladyphuket.com
          </a>
        </div>
      </footer>
    </>
  )
}
