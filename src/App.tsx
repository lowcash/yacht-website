import { useEffect } from 'react'

import './index.css'

const CONTACT_EMAIL = 'info@pinkladyphuket.com'

const STRIPE_ITEMS = [
  'Port clearance',
  'Customs',
  'Visas',
  'Provisioning',
  'Airport transfers',
  'Crew support',
  'Island tours',
]

export default function App() {
  useEffect(() => {
    // Reduced motion: the hero loop stays still (mockup behaviour)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelector('video')?.pause()
    }
  }, [])

  return (
    <>
      <header className='topbar'>
        <div className='wrap'>
          <a className='brand' href='#top' aria-label='Pink Lady Yacht Support Services, back to top'>
            <img src='/img/yacht/logo.webp' alt='Pink Lady logo' width={40} height={40} />
            <span>Pink Lady Yacht Support Services</span>
          </a>
          <nav className='topnav' aria-label='Main'>
            <a href='#why'>Why us</a>
            <a className='hide-s' href='#serve'>
              Thailand
            </a>
            <a href='#services'>Services</a>
            <a href='#contact'>Contact</a>
            <a className='mail hide-s' href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </nav>
        </div>
      </header>
      <main id='top'>
        <div className='hero'>
          <div className='hero-photo'>
            <video
              src='/video/hero-720.mp4'
              poster='/img/yacht/hero-poster.jpg'
              autoPlay
              muted
              loop
              playsInline
              aria-label='Yachts in Thai waters'
            />
          </div>
          <div className='wrap hero-copy'>
            <p className='eyebrow'>Yacht support services</p>
            <h1 className='h-xl'>Your premier partner for seamless yachting in Thailand</h1>
            <p className='lead'>
              Local expertise and a trusted network, so you can focus on enjoying your voyage while we handle the rest.
            </p>
            <p className='quote'>&ldquo;Effortless cruising, exceptional local care.&rdquo;</p>
          </div>
        </div>
        <div className='stripe' aria-hidden='true' data-marquee data-clip-ok>
          <div className='stripe-track'>
            {[0, 1].map((copy) => (
              <ul key={copy}>
                {STRIPE_ITEMS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <section id='why'>
          <div className='wrap grid-3'>
            <div className='col'>
              <h2 className='h-lg'>Why choose us?</h2>
            </div>
            <ul className='bullets why-list col'>
              <li>
                <b>Local Thai expertise</b>
                <span className='sub'>Smooth clearance and&nbsp;direct authority liaison.</span>
              </li>
              <li>
                <b>End-to-end support</b>
                <span className='sub'>Marine paperwork, visas and VIP concierge.</span>
              </li>
              <li>
                <b>Dedicated personal care</b>
                <span className='sub'>Direct, reliable shore support tailored to your vessel&rsquo;s schedule.</span>
              </li>
            </ul>
            <div className='col'>
              <p className='lead'>Dedicated support for all your yacht needs.</p>
            </div>
          </div>
        </section>
        <section id='serve'>
          <div className='wrap'>
            <p className='eyebrow'>Coverage</p>
            <h2 className='h-lg'>We serve yachts across Thailand</h2>
            <p className='lead' style={{ marginTop: 'var(--space-2)' }}>
              Seamless yacht support at major marinas and ports throughout Thailand.
            </p>
            <div className='serve-photos'>
              <figure className='tall'>
                <img
                  src='/img/yacht/coverage-tall.jpg'
                  alt='Aerial view of small white boats on deep turquoise water'
                />
              </figure>
              <figure className='wide'>
                <img
                  src='/img/yacht/coverage-wide.jpg'
                  alt='Sailing yacht anchored in clear turquoise water beside a rocky headland'
                />
              </figure>
              <figure className='half'>
                <img src='/img/yacht/coverage-half.jpg' alt='Limestone islands rising from the sea under a hazy sky' />
              </figure>
            </div>
          </div>
        </section>
        <section id='services' className='services'>
          <div className='wrap'>
            <p className='eyebrow'>What we do</p>
            <h2 className='h-lg' style={{ marginBottom: 'var(--space-4)' }}>
              Services
            </h2>
            <div className='svc-grid'>
              <div>
                <span className='svc-num' aria-hidden='true'>
                  01
                </span>
                <h3 className='h-md'>Marine service</h3>
                <ul className='bullets'>
                  <li>Complete port clearance (arrival, departure, permits)</li>
                  <li>Customs, immigration and&nbsp;harbour department formalities</li>
                  <li>Technical support and shore services for captain and crew</li>
                </ul>
              </div>
              <div>
                <span className='svc-num' aria-hidden='true'>
                  02
                </span>
                <h3 className='h-md'>Visa assistance</h3>
                <ul className='bullets'>
                  <li>DTV, long-stay, tourist and business visas</li>
                  <li>Fast-track immigration appointments and extensions</li>
                  <li>Full legal documentation and certified translations</li>
                </ul>
              </div>
              <div>
                <span className='svc-num' aria-hidden='true'>
                  03
                </span>
                <h3 className='h-md'>Concierge and lifestyle</h3>
                <ul className='bullets'>
                  <li>VIP airport transfers and car rental</li>
                  <li>Fine dining, event coordination and island tours</li>
                  <li>Onboard wellness, Thai massage and private photography</li>
                  <li>High-end onboard provisioning and floral arrangements</li>
                </ul>
              </div>
              <div>
                <span className='svc-num' aria-hidden='true'>
                  04
                </span>
                <h3 className='h-md'>Customs consultancy and coordination</h3>
                <ul className='bullets'>
                  <li>Expert guidance on importing yacht spare parts and components</li>
                  <li>Coordination and problem-solving with customs authorities</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer id='contact' className='contact'>
        <div className='wrap'>
          <div className='contact-grid'>
            <div>
              <p className='eyebrow'>Contact</p>
              <h2 className='h-lg'>Connect with us</h2>
              <p className='lead' style={{ marginTop: 'var(--space-2)' }}>
                Get in touch for port clearance, visas, concierge and&nbsp;customs support
              </p>
            </div>
            <div>
              <a className='contact-line' href='tel:+66851904836'>
                <small>Phone</small>+66 85 190 4836
              </a>
              <a className='contact-line' href={`mailto:${CONTACT_EMAIL}`}>
                <small>Email</small>
                {CONTACT_EMAIL}
              </a>
              <a className='contact-line' href='https://pinkladyphuket.com' rel='noopener'>
                <small>Web</small>pinkladyphuket.com
              </a>
            </div>
          </div>
          <a className='foot-brand' href='#top'>
            <img src='/img/yacht/logo.webp' alt='' width={40} height={40} />
            <span>Pink Lady Yacht Support Services</span>
          </a>
        </div>
      </footer>
    </>
  )
}
