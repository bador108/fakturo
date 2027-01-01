'use client'

import { useId, useState } from 'react'
import {
  COLLECTION_COST_PAUSHAL,
  LATE_PAYMENT_RATES,
  type HalfYear,
  interestForPeriod,
  paymentTimelineSentence,
} from '@/lib/blog/late-payment'
import { formatKc, parseAmount } from '@/lib/vat'

const C = {
  fg: '#0c0c0e',
  fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#fafafa',
}

function formatDatePlus(iso: string, days: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days))
  if (Number.isNaN(date.getTime())) return null
  return `${date.getUTCDate()}. ${date.getUTCMonth() + 1}. ${date.getUTCFullYear()}`
}

export function LatePaymentCalculator() {
  const id = useId()
  const [amount, setAmount] = useState('50 000')
  const [due, setDue] = useState('2026-09-15')
  const [days, setDays] = useState('30')
  const [half, setHalf] = useState<HalfYear>('h2')
  const [includePaushal, setIncludePaushal] = useState(true)

  const value = parseAmount(amount)
  const delay = Number(String(days).replace(',', '.'))
  const valid = Number.isFinite(value) && value >= 0 && Number.isFinite(delay) && delay >= 0 && delay <= 4000
  const interest = valid ? interestForPeriod(value, delay, half) : NaN
  const rate = LATE_PAYMENT_RATES[half]
  const paidOn = formatDatePlus(due, valid ? delay : 0)

  return (
    <aside style={{ margin: '8px 0 32px', padding: '20px 22px', borderRadius: 14, border: `1px solid ${C.border}`, background: C.soft }}>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.fg, marginBottom: 6 }}>Kalkulačka úroku z prodlení a splatnosti</div>
      <p style={{ fontSize: 14, lineHeight: 1.6, color: C.muted, margin: '0 0 16px' }}>
        Spočítá zákonný úrok z prodlení pro rok 2026 a 1. pololetí 2027 podle vzorce z článku: dlužná částka × roční sazba × počet dní / 365.
        Sazba je repo sazba ČNB k prvnímu dni pololetí, v němž prodlení začalo, plus 8 procentních bodů.
      </p>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div>
          <label htmlFor={`${id}-amount`} style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Dlužná částka (Kč)</label>
          <input
            id={`${id}-amount`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 16, fontWeight: 600 }}
          />
        </div>
        <div>
          <label htmlFor={`${id}-due`} style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Datum splatnosti</label>
          <input
            id={`${id}-due`}
            type="date"
            value={due}
            onChange={e => setDue(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 16 }}
          />
        </div>
        <div>
          <label htmlFor={`${id}-days`} style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Počet dní po splatnosti</label>
          <input
            id={`${id}-days`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={days}
            onChange={e => setDays(e.target.value)}
            style={{ width: '100%', padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 16, fontWeight: 600 }}
          />
        </div>
      </div>
      <fieldset style={{ border: 0, margin: '16px 0 0', padding: 0 }}>
        <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Prodlení začalo</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(['h1', 'h2', 'h1_2027'] as const).map(value => (
            <button
              key={value}
              type="button"
              aria-pressed={half === value}
              onClick={() => setHalf(value)}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: `1px solid ${half === value ? C.primary : C.border}`,
                background: half === value ? C.primary : '#fff',
                color: half === value ? '#fff' : C.fg2,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {LATE_PAYMENT_RATES[value].label} ({String(LATE_PAYMENT_RATES[value].interest).replace('.', ',')} %)
            </button>
          ))}
        </div>
      </fieldset>
      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 14, fontSize: 14, lineHeight: 1.5, color: C.fg2 }}>
        <input type="checkbox" checked={includePaushal} onChange={e => setIncludePaushal(e.target.checked)} style={{ marginTop: 3, accentColor: C.primary }} />
        <span>Přičíst paušální náhradu nákladů 1 200 Kč, která může připadat mezi podnikateli u každé pohledávky.</span>
      </label>
      <div style={{ marginTop: 16, padding: '14px 16px', borderRadius: 10, background: '#fff', border: `1px solid ${C.border}` }}>
        {valid ? (
          <>
            <p style={{ margin: '0 0 8px', fontSize: 15, color: C.fg2 }}>
              Při sazbě {String(rate.interest).replace('.', ',')} % ročně (repo {String(rate.repo).replace('.', ',')} % + 8 p. b.) je úrok z prodlení za {delay} dní{' '}
              <strong>{formatKc(interest)}</strong>.
            </p>
            {paidOn && (
              <p style={{ margin: '0 0 8px', fontSize: 14, color: C.muted }}>
                {paymentTimelineSentence(due, delay, paidOn)}
              </p>
            )}
            {includePaushal && (
              <p style={{ margin: 0, fontSize: 15, color: C.fg2 }}>
                S paušálem 1 200 Kč jde o {formatKc(interest + COLLECTION_COST_PAUSHAL)}. Paušál se týká vymezených obchodních vztahů, ne každého dluhu.
              </p>
            )}
          </>
        ) : (
          <p style={{ margin: 0, fontSize: 15, color: C.muted }}>Zadej kladnou částku a počet dní prodlení.</p>
        )}
      </div>
      <p style={{ fontSize: 13, lineHeight: 1.6, color: C.muted, margin: '12px 0 0' }}>
        Výpočet je orientační. Sazbu i počítání času ověř podle konkrétní pohledávky a zdrojů v článku. Zvýšení repo sazby od 6. 11. 2026 na 4,00 % už začaté prodlení ve 2. pololetí 2026 nemění. Pro prodlení, které začne v 1. pololetí 2027, je zákonný úrok 12 % ročně (repo 4 % + 8 p. b.).
      </p>
    </aside>
  )
}
