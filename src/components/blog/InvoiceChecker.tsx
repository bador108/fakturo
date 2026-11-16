'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'

const C = {
  fg: '#0c0c0e',
  fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#fafafa',
}

type Mode = 'neplatce' | 'platce'
type Level = 'required' | 'recommended' | 'forbidden'

type Item = { id: string; label: string; level: Level; hint?: string }

const SHARED: Item[] = [
  { id: 'supplier', label: 'Jméno nebo obchodní firma, adresa a IČO dodavatele', level: 'required' },
  { id: 'register', label: 'Údaj o zápisu v rejstříku nebo evidenci podle § 435 občanského zákoníku', level: 'required', hint: 'Na obchodní listině podnikatele.' },
  { id: 'customer', label: 'Označení odběratele (jméno nebo název, adresa, IČO, pokud ho má)', level: 'required' },
  { id: 'number', label: 'Jedinečné číslo faktury', level: 'required' },
  { id: 'issue-date', label: 'Datum vystavení', level: 'required' },
  { id: 'description', label: 'Popis plnění, množství a cena', level: 'required' },
  { id: 'total', label: 'Částka k úhradě', level: 'required' },
  { id: 'due', label: 'Datum splatnosti', level: 'recommended', hint: 'Pro platbu praktické, obecně to není povinná zákonná náležitost každé faktury.' },
  { id: 'account', label: 'Číslo účtu a variabilní symbol', level: 'recommended', hint: 'Usnadní párování platby, obecně to není povinná náležitost každé faktury.' },
]

const NON_PAYER: Item[] = [
  ...SHARED,
  { id: 'non-payer-note', label: 'Poznámka, že dodavatel není plátcem DPH', level: 'recommended', hint: 'Zákon ji nevyžaduje, odběrateli ale ušetří dotaz.' },
  { id: 'vat-line', label: 'Vyčíslené DPH nebo nadpis „daňový doklad“', level: 'forbidden', hint: 'Neplátce DPH na běžné tuzemské faktuře vyčíslit nesmí.' },
]

const PAYER: Item[] = [
  ...SHARED,
  { id: 'supplier-vat', label: 'DIČ dodavatele', level: 'required' },
  { id: 'customer-vat', label: 'DIČ odběratele, pokud mu bylo přiděleno', level: 'required' },
  { id: 'duzp', label: 'Datum uskutečnění plnění nebo přijetí úplaty, liší-li se od data vystavení', level: 'required', hint: 'Pravidla DUZP závisí na druhu plnění.' },
  { id: 'unit', label: 'Množství a jednotková cena bez DPH', level: 'required' },
  { id: 'base', label: 'Základ daně zvlášť pro každou sazbu DPH', level: 'required' },
  { id: 'rate', label: 'Sazba DPH a výše daně v korunách', level: 'required' },
  { id: 'reason', label: 'Důvod neúčtování české DPH (reverse charge, zahraničí, osvobození), pokud daň nevyčísluješ', level: 'required', hint: 'Plátce nemá vystavit fakturu bez DPH bez uvedení důvodu.' },
]

const LEVEL_LABEL: Record<Level, string> = {
  required: 'Potřebné údaje',
  recommended: 'Doporučené údaje',
  forbidden: 'Na dokladu být nesmí',
}

export function InvoiceChecker() {
  const id = useId()
  const [mode, setMode] = useState<Mode>('neplatce')
  const items = mode === 'neplatce' ? NON_PAYER : PAYER
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  const missingRequired = useMemo(
    () => items.filter(item => item.level === 'required' && !checked[item.id]),
    [items, checked],
  )
  const presentForbidden = useMemo(
    () => items.filter(item => item.level === 'forbidden' && checked[item.id]),
    [items, checked],
  )

  function toggle(itemId: string) {
    setChecked(prev => ({ ...prev, [itemId]: !prev[itemId] }))
  }

  function switchMode(next: Mode) {
    setMode(next)
    setChecked({})
  }

  return (
    <aside style={{ margin: '8px 0 32px', padding: '20px 22px', borderRadius: 14, border: `1px solid ${C.border}`, background: C.soft }}>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.fg, marginBottom: 6 }}>Kontrola údajů na faktuře</div>
      <p style={{ fontSize: 14, lineHeight: 1.6, color: C.muted, margin: '0 0 16px' }}>
        Zaškrtni, co na dokladu máš. Seznam vychází z článku{' '}
        <Link href="/blog/nalezitosti-faktury" style={{ color: C.primary }}>náležitosti faktury</Link>
        {' '}a z kontrol, které dělá formulář Fakturo. Nenahrazuje kontrolu účetní. U záloh, osvobození a přenesení daňové povinnosti se rozsah může lišit.
      </p>
      <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
        <legend style={{ fontSize: 13, fontWeight: 600, color: C.fg, marginBottom: 8 }}>Režim dodavatele</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          {([
            ['neplatce', 'Neplátce DPH'],
            ['platce', 'Plátce DPH'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => switchMode(value)}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                border: `1px solid ${mode === value ? C.primary : C.border}`,
                background: mode === value ? C.primary : '#fff',
                color: mode === value ? '#fff' : C.fg2,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      {(['required', 'recommended', 'forbidden'] as const).map(level => {
        const group = items.filter(item => item.level === level)
        if (!group.length) return null
        return (
          <div key={level} style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.fg, marginBottom: 8 }}>{LEVEL_LABEL[level]}</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {group.map(item => (
                <label key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.5, color: C.fg2 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(checked[item.id])}
                    onChange={() => toggle(item.id)}
                    style={{ marginTop: 3, accentColor: C.primary }}
                  />
                  <span>
                    {item.label}
                    {item.hint && <span style={{ display: 'block', fontSize: 13, color: C.muted }}>{item.hint}</span>}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )
      })}
      <div style={{ marginTop: 8, padding: '12px 14px', borderRadius: 10, background: '#fff', border: `1px solid ${C.border}`, fontSize: 15, lineHeight: 1.6, color: C.fg2 }}>
        {presentForbidden.length > 0 && (
          <p style={{ margin: '0 0 8px' }}>
            Na dokladu by nemělo být: {presentForbidden.map(item => item.label).join('; ')}.
          </p>
        )}
        {missingRequired.length > 0 ? (
          <p style={{ margin: 0 }}>
            Chybí ti ještě: {missingRequired.map(item => item.label).join('; ')}.
          </p>
        ) : (
          <p style={{ margin: 0 }}>
            Povinné položky z tohoto checklistu jsou zaškrtnuté. Před odesláním doklad i tak otevři a údaje zkontroluj.
          </p>
        )}
      </div>
      <p style={{ fontSize: 14, lineHeight: 1.6, color: C.muted, margin: '12px 0 0' }}>
        Vlastní PDF vyplníš v{' '}
        <Link href={mode === 'neplatce' ? '/faktura-online-zdarma?neplatce=1' : '/faktura-online-zdarma'} style={{ color: C.primary }}>
          {mode === 'neplatce' ? 'generátoru pro neplátce' : 'generátoru faktur'}
        </Link>
        . Formulář hlídá alespoň jméno dodavatele, odběratele a položku s cenou.
        <span className="sr-only" id={`${id}-note`}>
          {' '}Kontrola je pomůcka, ne daňová rada.
        </span>
      </p>
    </aside>
  )
}
