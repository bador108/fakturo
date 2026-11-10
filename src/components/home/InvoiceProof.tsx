import React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { localeCountry } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { demoAmount, formatMoney } from '@/lib/money'
import { FK, FK_RADIUS, FK_TYPE } from '@/lib/design/tokens'

// Skutečně vypadající faktura z generátoru s fiktivními údaji, místo abstraktní grafiky v úvodu.
// Čísla v kroužcích odkazují na poznámky pod fakturou (co Fakturo na faktuře udělá za tebe).
// ARES je jen pro české firmy (viz czOnly v lib/pricing), jinde se poznámka nezobrazuje.

// Dekorativní vzor ve tvaru QR kódu. Schválně NEJDE naskenovat: fiktivní účet by mohl patřit někomu skutečnému.
function PseudoQr({ size = 76 }: { size?: number }) {
  const n = 21
  const cells: [number, number][] = []
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7
    for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]] as const) {
      if (inBox(ox, oy)) {
        const dx = x - ox, dy = y - oy
        return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
      }
    }
    return null
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const f = finder(x, y)
    if (f === true) cells.push([x, y])
    else if (f === null && ((x * 7 + y * 13 + x * y * 3) % 5 === 0 || (x + y * 2) % 7 === 0)) cells.push([x, y])
  }
  return (
    <svg width={size} height={size} viewBox={`-1 -1 ${n + 2} ${n + 2}`} aria-hidden style={{ display: 'block', background: FK.surface }}>
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={FK.ink} />)}
    </svg>
  )
}

function Marker({ n }: { n: number }) {
  return (
    <span aria-hidden style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: 999,
      border: `1px solid ${FK.accent}`, color: FK.accentStrong, fontSize: 10, fontWeight: 700, lineHeight: 1, flexShrink: 0,
      fontVariantNumeric: 'tabular-nums', background: FK.surface,
    }}>{n}</span>
  )
}

const label: React.CSSProperties = { fontSize: 11, color: FK.muted, margin: '0 0 3px', fontWeight: 500 }
const num: React.CSSProperties = { fontVariantNumeric: 'tabular-nums' }

export function InvoiceProof({ compact = false }: { compact?: boolean }) {
  const t = useTranslations('demo')
  const h = useTranslations('home')
  const locale = useLocale() as Locale
  const country = localeCountry(locale)
  const money = (czk: number) => formatMoney(demoAmount(czk, country.currency), country.currency, country.formatLocale)
  const date = (iso: string) => new Intl.DateTimeFormat(country.formatLocale, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(`${iso}T12:00:00Z`))
  const cs = locale === 'cs'
  const items: [string, number][] = [[t('item1'), 20000], [t('item2'), 4000], [t('item3'), 850]]
  // Poznámky v pořadí, v jakém je čte oko na faktuře; čísla se přečíslují, když ARES chybí.
  const notes = [cs && { key: 'ares', text: h('proofNoteAres') }, { key: 'qr', text: h('proofNoteQr') }, { key: 'pdf', text: h('proofNotePdf') }].filter(Boolean) as { key: string; text: string }[]
  const nr = (key: string) => notes.findIndex(n => n.key === key) + 1
  const pad = compact ? 18 : 24

  return (
    <figure style={{ margin: 0 }} data-nosnippet="">
      <div aria-hidden style={{ background: FK.surface, border: `1px solid ${FK.lineStrong}`, borderRadius: FK_RADIUS.doc, padding: pad, color: FK.ink, fontSize: 13 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, paddingBottom: 14, borderBottom: `1px solid ${FK.ink}` }}>
          <span style={{ fontSize: compact ? 18 : 20, fontWeight: 600, letterSpacing: '-0.01em' }}>{t('invoice')} <span style={num}>2026/042</span></span>
          <span style={{ fontSize: 11, color: FK.muted, ...num }}>{date('2026-11-10')}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, padding: '14px 0', borderBottom: `1px solid ${FK.line}` }}>
          <div>
            <p style={label}>{t('supplier')}</p>
            <p style={{ margin: 0, fontWeight: 600 }}>{t('supplierName')}</p>
            <p style={{ margin: 0, color: FK.muted, fontSize: 12, ...num }}>{t('companyId', { id: '12345678' })}</p>
            {cs && <p style={{ margin: 0, color: FK.muted, fontSize: 12 }}>{h('proofNonVat')}</p>}
          </div>
          <div>
            <p style={{ ...label, display: 'flex', alignItems: 'center', gap: 6 }}>{t('customer')}{cs && <Marker n={nr('ares')} />}</p>
            <p style={{ margin: 0, fontWeight: 600 }}>{t('customerName')}</p>
            <p style={{ margin: 0, color: FK.muted, fontSize: 12, ...num }}>{t('companyId', { id: '87654321' })}</p>
          </div>
        </div>

        <div style={{ padding: '6px 0', borderBottom: `1px solid ${FK.line}` }}>
          {items.map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0' }}>
              <span style={{ color: FK.ink2, minWidth: 0 }}>{k}</span><span style={{ ...num, whiteSpace: 'nowrap' }}>{money(v)}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, paddingTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
            <PseudoQr size={compact ? 64 : 76} />
            <div style={{ fontSize: 11, color: FK.muted, lineHeight: 1.5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: FK.ink, fontWeight: 600, fontSize: 12, marginBottom: 2 }}>{h('proofQr')} <Marker n={nr('qr')} /></div>
              <div style={num}>{t('reference', { ref: '2026042' })}</div>
              <div style={num}>{h('proofDue')} {date('2026-11-24')}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ ...label, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>{h('proofToPay')} <Marker n={nr('pdf')} /></p>
            <p style={{ margin: 0, fontSize: compact ? 20 : 24, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap', ...num }}>{money(24850)}</p>
          </div>
        </div>
      </div>

      <figcaption style={{ marginTop: 14 }}>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
          {notes.map((n, i) => (
            <li key={n.key} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5, color: FK.body }}>
              <span style={{ marginTop: 1 }}><Marker n={i + 1} /></span>{n.text}
            </li>
          ))}
        </ol>
        <p style={{ margin: '10px 0 0', fontSize: 12, color: FK.muted, fontFamily: FK_TYPE.font }}>{h('proofCaption')}</p>
      </figcaption>
    </figure>
  )
}
