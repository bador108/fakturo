import type { ReactNode } from 'react'
import Link from 'next/link'
import { FK, FK_LAYOUT, FK_TYPE } from '@/lib/design/tokens'

// Rejstřík odkazů (návody, landing stránky) jako seznam s linkami, ne mřížka stejných karet.
// Nadpis každého odkazu zůstává H3 kvůli struktuře stránky pro vyhledávače.
export type IndexLink = { href: string; title: string; text: string }

export function LinkIndex({ id, label, title, text, more, links, itemHeading = 'h3' }: {
  id?: string
  label?: string
  title: ReactNode
  text?: ReactNode
  more?: ReactNode
  links: IndexLink[]
  // ProductLinks měly u odkazů jen <div>, ne nadpis — struktura nadpisů stránky se nemá měnit.
  itemHeading?: 'h3' | 'div'
}) {
  const Heading = itemHeading
  return (
    <section aria-labelledby={id} aria-label={id ? undefined : label} style={{ maxWidth: FK_LAYOUT.maxWidth, margin: '0 auto', paddingLeft: FK_LAYOUT.gutter, paddingRight: FK_LAYOUT.gutter, paddingTop: 56, paddingBottom: 56 }}>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-4 md:gap-16" style={{ borderTop: `1px solid ${FK.ink}`, paddingTop: 24, marginBottom: 24, alignItems: 'start' }}>
        <h2 id={id} style={{ ...FK_TYPE.h2, fontSize: 'clamp(1.6rem, 3.2vw, 2.4rem)', margin: 0 }}>{title}</h2>
        {(text || more) && (
          <div>
            {text && <p style={{ fontSize: 16, lineHeight: 1.6, color: FK.body, margin: '0 0 8px', maxWidth: FK_LAYOUT.measure }}>{text}</p>}
            {more}
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:gap-x-10">
        {links.map(l => (
          <Link key={l.href} href={l.href} className="group block" style={{ padding: '16px 0', borderTop: `1px solid ${FK.line}`, textDecoration: 'none', color: FK.ink }}>
            <Heading className="group-hover:underline underline-offset-4" style={{ fontSize: 16, fontWeight: 600, margin: '0 0 4px' }}>{l.title} <span aria-hidden className="fk-arrow" style={{ color: FK.accent }}>→</span></Heading>
            <div style={{ fontSize: 14, lineHeight: 1.55, color: FK.body }}>{l.text}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}
