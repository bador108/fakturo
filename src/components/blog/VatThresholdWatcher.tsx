'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import { VAT_IMMEDIATE_LIMIT, VAT_TURNOVER_LIMIT, vatThresholdStatus } from '@/lib/blog/vat-threshold'
import { formatKc, parseAmount } from '@/lib/vat'

const C = {
  fg: '#0c0c0e',
  fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#fafafa',
}

export function VatThresholdWatcher() {
  const id = useId()
  const [turnover, setTurnover] = useState('')
  const value = turnover.trim() === '' ? null : parseAmount(turnover)
  const result = value == null ? null : vatThresholdStatus(value)

  return (
    <aside style={{ margin: '8px 0 32px', padding: '20px 22px', borderRadius: 14, border: `1px solid ${C.border}`, background: C.soft }}>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.fg, marginBottom: 6 }}>Hlídač limitu pro plátcovství DPH</div>
      <p style={{ fontSize: 14, lineHeight: 1.6, color: C.muted, margin: '0 0 16px' }}>
        Porovná zadanou částku s limity {formatKc(VAT_TURNOVER_LIMIT)} a {formatKc(VAT_IMMEDIATE_LIMIT)}, které uvádí článek
        podle pravidel platných od roku 2025. Nejde o výpočet zákonného obratu podle § 4a zákona o DPH — některá plnění se nezapočítávají.
      </p>
      <div>
        <label htmlFor={`${id}-turnover`} style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
          Odhad obratu za kalendářní rok (Kč)
        </label>
        <input
          id={`${id}-turnover`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={turnover}
          onChange={e => setTurnover(e.target.value)}
          placeholder="např. 1 800 000"
          style={{ width: '100%', maxWidth: 320, padding: '10px 12px', borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 16, fontWeight: 600 }}
        />
      </div>
      <div style={{ marginTop: 16, padding: '14px 16px', borderRadius: 10, background: '#fff', border: `1px solid ${C.border}`, fontSize: 15, lineHeight: 1.6, color: C.fg2 }}>
        {result == null && <p style={{ margin: 0, color: C.muted }}>Zadej nezápornou částku, kterou chceš s limity porovnat.</p>}
        {result?.status === 'below' && (
          <p style={{ margin: 0 }}>
            Zadaná částka je do limitu {formatKc(result.limit)}. Povinná registrace z překročení tohoto limitu z tohoto porovnání neplyne.
            Sleduj obrat do konce roku; při překročení {formatKc(VAT_IMMEDIATE_LIMIT)} by vznikla povinnost už od následujícího dne.
          </p>
        )}
        {result?.status === 'next-year' && (
          <p style={{ margin: 0 }}>
            Zadaná částka je nad {formatKc(result.limit)}, ale do {formatKc(result.immediate)}. Podle pravidel v článku se podává přihláška
            do 10 pracovních dnů a plátcem se stáváš od 1. ledna následujícího roku, pokud si v přihlášce nezvolíš dřívější den.
          </p>
        )}
        {result?.status === 'immediate' && (
          <p style={{ margin: 0 }}>
            Zadaná částka je nad {formatKc(result.immediate)}. Podle pravidel v článku jsi plátcem hned od následujícího dne a přihlášku podáš do 10 pracovních dnů.
          </p>
        )}
      </div>
      <p style={{ fontSize: 13, lineHeight: 1.6, color: C.muted, margin: '12px 0 0' }}>
        Konkrétní započítání plnění ověř s účetní nebo daňovým poradcem. Podrobnosti jsou v článku{' '}
        <Link href="/blog/kdy-se-stat-platcem-dph" style={{ color: C.primary }}>kdy se stát plátcem DPH</Link>.
      </p>
    </aside>
  )
}
