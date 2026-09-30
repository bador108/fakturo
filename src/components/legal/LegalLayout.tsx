import type { ReactNode } from 'react'

// Společný vzhled právních dokumentů (GDPR, obchodní podmínky) v češtině i v anglickém překladu.
export const LC = {
  bg: '#ffffff', bgSoft: '#fafafa',
  fg: '#0c0c0e', fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
}
const cont = { maxWidth: 800, margin: '0 auto', padding: '0 32px' }

export function LegalSection({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} style={{ marginBottom: 48, scrollMarginTop: 96 }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 16px', letterSpacing: -0.5 }}>{title}</h2>
      <div style={{ fontSize: 15, color: LC.fg2, lineHeight: 1.75 }}>{children}</div>
    </section>
  )
}

export function LegalList({ items }: { items: string[] }) {
  return (
    <ul style={{ margin: '12px 0', padding: 0, listStyle: 'none' }}>
      {items.map(item => (
        <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
          <span style={{ color: LC.primary, fontWeight: 600, flexShrink: 0, marginTop: 1 }}>–</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function LegalDocument({ kicker, title, validity, notice, children }: { kicker: string; title: string; validity: string; notice?: ReactNode; children: ReactNode }) {
  return (
    <div style={{ background: LC.bg, color: LC.fg }}>
      <section style={{ ...cont, padding: '80px 32px 56px' }}>
        <div style={{ fontSize: 12, color: LC.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{kicker}</div>
        <h1 style={{ letterSpacing: -2.5, fontWeight: 600, fontSize: 'clamp(2rem, 4vw, 3.5rem)', lineHeight: 1.05, margin: '0 0 20px' }}>
          {title}
        </h1>
        <div style={{ fontSize: 14, color: LC.muted, padding: '12px 16px', background: LC.bgSoft, border: `1px solid ${LC.border}`, borderRadius: 8, display: 'inline-block' }}>
          {validity}
        </div>
        {notice && (
          <p style={{ fontSize: 14, color: LC.muted, lineHeight: 1.6, margin: '16px 0 0', maxWidth: 640 }}>{notice}</p>
        )}
      </section>
      <div style={{ ...cont, padding: '0 32px 96px' }}>{children}</div>
    </div>
  )
}
