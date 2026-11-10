import React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { localeCountry } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { demoAmount, formatMoney } from '@/lib/money'
import { FK, FK_RADIUS, FK_TYPE } from '@/lib/design/tokens'

// Skutečně vypadající faktura z generátoru s fiktivními údaji, místo abstraktní grafiky v úvodu.
// Bez očíslovaných kroužků a poznámek pod fakturou (působily jako výplň): ARES, QR platbu i PDF
// vysvětluje text úvodu a sekce Funkce. Pod fakturou zůstává jen jedna věta, že údaje jsou vymyšlené.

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
            <p style={label}>{t('customer')}</p>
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
              <div style={{ color: FK.ink, fontWeight: 600, fontSize: 12, marginBottom: 2 }}>{h('proofQr')}</div>
              <div style={num}>{t('reference', { ref: '2026042' })}</div>
              <div style={num}>{h('proofDue')} {date('2026-11-24')}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={label}>{h('proofToPay')}</p>
            <p style={{ margin: 0, fontSize: compact ? 20 : 24, fontWeight: 600, letterSpacing: '-0.01em', whiteSpace: 'nowrap', ...num }}>{money(24850)}</p>
          </div>
        </div>
      </div>

      <figcaption style={{ marginTop: 12, fontSize: 12, lineHeight: 1.5, color: FK.muted, fontFamily: FK_TYPE.font }}>{h('proofCaption')}</figcaption>
    </figure>
  )
}
