'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'

export function parseAmount(v: string): number {
  const n = Number(v.replace(/[\s  ]/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

// Symbol měny v poli (Kč, €, $, £, zł) podle jazyka rozhraní
function currencySymbol(currency: string, locale: string): string {
  const part = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0).find(p => p.type === 'currency')
  return part?.value ?? currency
}

export function TaxNumberField({ label, value, onChange, hint, currency, disabled }: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  currency: string
  disabled?: boolean
}) {
  const locale = useLocale()
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <div className="relative">
        <input
          inputMode="decimal"
          value={value}
          disabled={disabled}
          onChange={e => onChange(e.target.value)}
          className={cn(
            'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand',
            disabled && 'opacity-50',
          )}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">{currencySymbol(currency, locale)}</span>
      </div>
      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  )
}
