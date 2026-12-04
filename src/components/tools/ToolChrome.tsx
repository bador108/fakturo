import type { ReactNode } from 'react'
import Link from 'next/link'
import { TOOL_C, TOOL_LINKS, body, h2, link } from '@/components/tools/tool-ui'

export function ToolSiblings({ current }: { current: string }) {
  const others = TOOL_LINKS.filter(item => item.href !== current)
  return (
    <section style={{ margin: '56px 0 8px' }}>
      <h2 style={{ ...h2, margin: '0 0 16px' }}>Další nástroje zdarma</h2>
      <div style={{ display: 'grid', gap: 12 }}>
        {others.map(item => (
          <p key={item.href} style={{ ...body, fontSize: 16, margin: 0 }}>
            <Link href={item.href} style={link}>{item.title}</Link>
            {` — ${item.text}`}
          </p>
        ))}
      </div>
    </section>
  )
}

export function ToolCta({
  title,
  text,
  primaryHref,
  primaryLabel,
}: {
  title: string
  text: string
  primaryHref: string
  primaryLabel: string
}) {
  return (
    <section style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 112px' }}>
      <div style={{ padding: '32px 28px 36px', borderRadius: 18, border: `1px solid ${TOOL_C.border}` }}>
        <h2 style={{ fontSize: 26, fontWeight: 600, letterSpacing: -1, lineHeight: 1.15, margin: '0 0 10px' }}>{title}</h2>
        <p style={{ fontSize: 16, lineHeight: 1.6, color: TOOL_C.muted, margin: '0 0 22px' }}>{text}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <Link
            href={primaryHref}
            className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
            style={{ background: TOOL_C.primary, color: '#ffffff', padding: '13px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}
          >
            {primaryLabel}
          </Link>
          <Link
            href="/sign-up"
            className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
            style={{ background: '#ffffff', color: TOOL_C.fg2, padding: '12px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: `1px solid ${TOOL_C.border}` }}
          >
            Založit účet
          </Link>
        </div>
      </div>
    </section>
  )
}

// note = jedna věta pod úvodem, která odliší stránku od příbuzné stránky (s popisným odkazem).
export function ToolHero({ kicker, title, intro, note }: { kicker?: string; title: string; intro: string; note?: ReactNode }) {
  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ fontSize: 12, color: TOOL_C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>
        {kicker ?? 'Nástroj zdarma'}
      </div>
      <h1 style={{ fontWeight: 600, fontSize: 'clamp(2.3rem, 5vw, 4rem)', lineHeight: 1.04, letterSpacing: -2.5, margin: '0 0 20px' }}>
        {title}
      </h1>
      <p style={{ fontSize: 19, lineHeight: 1.6, color: TOOL_C.muted, margin: note ? '0 0 16px' : '0 0 36px' }}>{intro}</p>
      {note && <p style={{ fontSize: 16, lineHeight: 1.6, color: TOOL_C.muted, margin: '0 0 36px' }}>{note}</p>}
    </div>
  )
}
