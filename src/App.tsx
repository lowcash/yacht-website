import { Fragment, useEffect, useRef, useState } from 'react'

import { type Line, content } from './content'
import './index.css'
import { asset } from './lib/asset'
import {
  EMAIL_URL,
  NAV_SECTIONS,
  PHONE_URL,
  SECTION_IDS,
  SERVICE_IDS,
  type ServiceId,
  WHATSAPP_URL,
} from './lib/constants'
import { startChapters } from './voyage/chapters'
import { startFilms } from './voyage/films'
import { phone } from './voyage/media'
import { fitRules } from './voyage/rules'
import { startVoyage } from './voyage/voyage'

const { contacts, bar, hero, why, contact } = content

/** Text in which a word with a hyphen is never broken at it. */
function Words({ text }: { text: string }) {
  return text.split(/([^\s]+-[^\s]+)/).map((part, i) =>
    i % 2 ? (
      <span className='nw' key={i}>
        {part}
      </span>
    ) : (
      part
    ),
  )
}

/** Headline lines; the second part of a line drops to its own line on phones. */
function Lines({ lines }: { lines: Line[] }) {
  return lines.map((line, i) => (
    <Fragment key={i}>
      <span>
        {typeof line === 'string' ? (
          line
        ) : (
          <>
            {line[0]} <em>{line[1]}</em>
          </>
        )}
      </span>
      {i < lines.length - 1 && (
        <>
          {' '}
          <br />
        </>
      )}
    </Fragment>
  ))
}

function List({ items }: { items: string[] }) {
  return (
    <ul className='list'>
      {items.map((item) => (
        <li key={item}>
          <Words text={item} />
        </li>
      ))}
    </ul>
  )
}

function WhatsAppButton() {
  return (
    <a className='btn' href={WHATSAPP_URL}>
      <span>{hero.action}</span>
      <svg viewBox='0 0 22 12' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
        <path d='M0 6h20M15 1l5 5-5 5' />
      </svg>
    </a>
  )
}

/** Own drawings of the two chat marks: a round bubble with a handset, a wide bubble. */
function ChatIcon({ app }: { app: 'whatsapp' | 'line' }) {
  return (
    <svg className='mark' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
      {app === 'whatsapp' ? (
        <>
          <path d='M3 21l1.4-4.6A9 9 0 1 1 7.7 19.7z' strokeLinejoin='round' />
          <path
            d='M9.2 7.6l1.3 2.6-.9 1.1c.7 1.4 1.7 2.4 3.1 3.1l1.1-.9 2.6 1.3c-.2 1.3-1.200 1.900-2.400 1.800-3.300-.4-6.200-3.300-6.600-6.600-.1-1.200.5-2.200 1.800-2.400z'
            fill='currentColor'
            stroke='none'
          />
        </>
      ) : (
        <path
          d='M12 4c5 0 9 3.100 9 7 0 4.200-5.200 7.600-9 9.500.3-1.300.4-2.200-.5-2.600C6.700 17.300 3 14.500 3 11c0-3.900 4-7 9-7z'
          fill='currentColor'
          stroke='none'
        />
      )}
    </svg>
  )
}

/** A film in the chart's own frame: a still at first, the video is added by startFilms. `small` is the phone version. */
function Film({ name, small, className = '' }: { name: string; small?: boolean; className?: string }) {
  const phoneName = small ? `${name}-s` : undefined
  return (
    <figure className={`film ${className}`.trim()} data-film={name} data-small={phoneName} aria-hidden='true'>
      <picture className='view'>
        {phoneName && <source media='(max-width: 700px)' srcSet={asset(`/img/film/${phoneName}.webp`)} />}
        <img src={asset(`/img/film/${name}.webp`)} alt='' loading='lazy' decoding='async' />
      </picture>
    </figure>
  )
}

function TopBar({ active }: { active: string | null }) {
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('open', open)
    const main = document.querySelector('main')
    if (main) main.inert = open
    if (!open) return
    const close = () => setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      close()
      menu.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    phone.addEventListener('change', close)
    return () => {
      window.removeEventListener('keydown', onKey)
      phone.removeEventListener('change', close)
    }
  }, [open])

  const closeOnLink = (e: React.MouseEvent) => {
    if ((e.target as Element).closest('a')) setOpen(false)
  }

  return (
    <header className='bar' onClickCapture={closeOnLink}>
      <a className='logo' href='#top' aria-label={bar.home}>
        <img src={asset('/img/yacht/logo.webp')} alt='' width={66} height={66} />
      </a>
      <button
        ref={menu}
        className='menu'
        type='button'
        aria-expanded={open}
        aria-controls='nav'
        onClick={() => setOpen(!open)}
      >
        <span>{open ? bar.closeMenu : bar.openMenu}</span>
        <i aria-hidden='true' />
      </button>
      <nav className='nav' id='nav' aria-label={bar.navigation}>
        {NAV_SECTIONS.map(({ id, label }) => (
          <a key={id} href={`#${id}`} aria-current={active === id ? 'true' : undefined}>
            {label}
          </a>
        ))}
        <WhatsAppButton />
      </nav>
    </header>
  )
}

const WIDE_TILES = 6

/** The aerial map under the whole page: six tiles on wide screens (index.css hides the rest), eight on phones. */
function Sea() {
  return (
    <div className='sea' aria-hidden='true'>
      {[1, 2, 3, 4, 5, 6, 7, 8].map((tile, i) => (
        <picture key={tile} style={{ '--i': i } as React.CSSProperties}>
          <source media='(max-width: 700px)' srcSet={asset(`/img/map/phone-${tile}.webp`)} />
          <img
            src={asset(`/img/map/${tile <= WIDE_TILES ? 'wide' : 'phone'}-${tile}.webp`)}
            alt=''
            loading={i ? 'lazy' : undefined}
            fetchPriority={i ? undefined : 'high'}
            decoding='async'
          />
        </picture>
      ))}
    </div>
  )
}

function Fleet() {
  const fleet = useRef<HTMLDivElement>(null)
  useEffect(() => (fleet.current ? startVoyage(fleet.current) : undefined), [])
  return (
    <div className='fleet' aria-hidden='true' ref={fleet}>
      <canvas />
      <img className='shade' src={asset('/img/yacht/shadow.webp')} alt='' />
      <img className='boat' src={asset('/img/yacht/yacht.webp')} alt='' />
    </div>
  )
}

const FILMS: Partial<Record<ServiceId, React.ReactNode>> = {
  marine: <Film name='marine' small />,
  customs: <Film name='customs' small />,
  visas: <Film name='visas' small />,
  concierge: <Film name='concierge' small />,
}

function Service({ id }: { id: ServiceId }) {
  const { title, items } = content[id]
  return (
    <section className='scene service' id={id}>
      {FILMS[id]}
      <h2>
        <Lines lines={title} />
      </h2>
      <List items={items} />
    </section>
  )
}

function Contact() {
  return (
    <section className='contact' id='contact'>
      <Film name='contact' small className='reel' />
      <div className='ways'>
        <figure className='film owner'>
          <span className='view'>
            <img
              src={asset('/img/founder.webp')}
              width={909}
              height={1136}
              alt={contact.founderPhoto}
              loading='lazy'
              decoding='async'
            />
          </span>
          <figcaption>
            {contact.founder}
            <span>{contact.founderRole}</span>
          </figcaption>
        </figure>
        <div className='talk'>
          <h2>{contact.title}</h2>
          <p className='say'>{contact.text}</p>
          <div className='direct'>
            <a href={PHONE_URL}>{contacts.phone.replace(/ /g, '\u00a0')}</a>
            <a href={EMAIL_URL}>{contacts.email}</a>
          </div>
          <div className='chat'>
            <a className='btn' href={WHATSAPP_URL}>
              <ChatIcon app='whatsapp' />
              <span>{contact.whatsapp}</span>
            </a>
            <a className='btn' href={contacts.line}>
              <ChatIcon app='line' />
              <span>{contact.line}</span>
            </a>
          </div>
        </div>
        <div className='codes'>
          <a href={WHATSAPP_URL}>
            <img src={asset('/img/yacht/qr-whatsapp.png')} alt='' width={170} height={170} loading='lazy' />
            {contact.openWhatsapp}
          </a>
          <a href={contacts.line}>
            <img src={asset('/img/yacht/qr-line.png')} alt='' width={170} height={170} loading='lazy' />
            {contact.openLine}
          </a>
        </div>
      </div>
      <footer className='legal'>
        <span>
          ©&nbsp;
          {/* the built page carries the year of the build, and hydration leaves that text: write today's year over it */}
          <span
            suppressHydrationWarning
            ref={(el) => {
              if (el) el.textContent = String(new Date().getFullYear())
            }}
          >
            {new Date().getFullYear()}
          </span>{' '}
          {content.company.name}
        </span>
        <span>{content.company.location}</span>
      </footer>
    </section>
  )
}

export default function App() {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => startFilms(), [])
  // dev server only: ?menu=b|c tries the other markers of the chapter in view (a is the one built in)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const variant = new URLSearchParams(location.search).get('menu')
    if (variant !== 'b' && variant !== 'c') return
    document.documentElement.dataset.menu = variant
    void import('./menu-variants.css')
  }, [])
  useEffect(() => fitRules(), [])
  // after the children's effects: the voyage has measured the page by now
  useEffect(() => startChapters(SECTION_IDS, setActive), [])

  return (
    <>
      <TopBar active={active} />
      <Sea />
      <Fleet />
      <main id='top'>
        <section className='scene' id='hero'>
          <h1>
            <Lines lines={hero.title} />
          </h1>
          <div className='start'>
            <p className='lead'>{hero.lead}</p>
            <WhatsAppButton />
          </div>
          <a className='cue' href={`#${SERVICE_IDS[0]}`} aria-label={hero.more}>
            <svg viewBox='0 0 28 16' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
              <path d='M2 2l12 11L26 2' />
            </svg>
          </a>
        </section>
        {SERVICE_IDS.map((id) => (
          <Service key={id} id={id} />
        ))}
        <section className='scene' id='motto'>
          <Film name='motto' small />
          <blockquote>
            <Lines lines={content.motto} />
          </blockquote>
        </section>
        <section className='scene' id='why'>
          <h2>
            <Lines lines={why.title} />
          </h2>
          <p>{why.text}</p>
          <ul className='list'>
            {why.reasons.map((reason) => (
              <li key={reason.title}>
                <b>
                  <Words text={reason.title} />
                </b>
                <span>{reason.text}</span>
              </li>
            ))}
          </ul>
        </section>
        <Contact />
      </main>
    </>
  )
}
