'use client'

import { useId, useState } from 'react'
import { cn } from '@/lib/utils'
import { formatKc, parseAmount, vatFromGross, vatFromNet } from '@/lib/vat'

type Mode = 'net' | 'gross'
const RATES = [21, 12, 0] as const

const chip = 'px-4 py-2 rounded-lg text-sm font-semibold border transition-colors'
const chipOn = 'bg-green-700 border-green-700 text-white'
const chipOff = 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'

export function VatCalculator() {
  const id = useId()
  const [mode, setMode] = useState<Mode>('net')
  const [amount, setAmount] = useState('10 000')
  const [rate, setRate] = useState<number | 'custom'>(21)
  const [customRate, setCustomRate] = useState('23')

  const effectiveRate = rate === 'custom' ? parseAmount(customRate) : rate
  const value = parseAmount(amount)
  const valid = Number.isFinite(value) && Number.isFinite(effectiveRate) && effectiveRate >= 0 && effectiveRate < 100
  const result = valid ? (mode === 'net' ? vatFromNet(value, effectiveRate) : vatFromGross(value, effectiveRate)) : null
  const rateLabel = valid ? `${String(effectiveRate).replace('.', ',')} %` : ''

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-8 grid gap-8 md:grid-cols-[1fr_1fr]">
      <div className="space-y-6">
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900 mb-2">Zadávám cenu</legend>
          <div className="flex flex-wrap gap-2">
            {(['net', 'gross'] as const).map(m => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cn(chip, mode === m ? chipOn : chipOff)}>
                {m === 'net' ? 'bez DPH' : 's DPH'}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${id}-amount`} className="block text-sm font-semibold text-slate-900 mb-2">
            Částka {mode === 'net' ? 'bez DPH' : 's DPH'} (Kč)
          </label>
          <input
            id={`${id}-amount`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className="w-full bg-white border border-slate-200 text-slate-900 rounded-xl px-4 py-3 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-green-700/30 focus:border-green-700"
          />
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-slate-900 mb-2">Sazba DPH</legend>
          <div className="flex flex-wrap items-center gap-2">
            {RATES.map(r => (
              <button key={r} type="button" aria-pressed={rate === r} onClick={() => setRate(r)} className={cn(chip, rate === r ? chipOn : chipOff)}>
                {r} %
              </button>
            ))}
            <button type="button" aria-pressed={rate === 'custom'} onClick={() => setRate('custom')} className={cn(chip, rate === 'custom' ? chipOn : chipOff)}>
              Jiná
            </button>
            {rate === 'custom' && (
              <span className="inline-flex items-center gap-1">
                <input
                  aria-label="Vlastní sazba DPH v procentech"
                  type="text"
                  inputMode="decimal"
                  value={customRate}
                  onChange={e => setCustomRate(e.target.value)}
                  className="w-16 bg-white border border-slate-200 text-slate-900 rounded-lg px-2 py-2 text-sm font-semibold text-right focus:outline-none focus:ring-2 focus:ring-green-700/30"
                />
                <span className="text-sm text-slate-600">%</span>
              </span>
            )}
          </div>
        </fieldset>
      </div>

      <div aria-live="polite" className="rounded-xl bg-slate-50 border border-slate-100 p-5 md:p-6 flex flex-col justify-center">
        {result ? (
          <dl className="space-y-4">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">Základ daně (bez DPH)</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">{formatKc(result.net)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600">DPH {rateLabel}</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">{formatKc(result.vat)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-slate-200 pt-4">
              <dt className="font-semibold text-slate-900">Celkem s DPH</dt>
              <dd className="text-2xl font-semibold text-green-700 tabular-nums">{formatKc(result.gross)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-slate-600">Zadej částku a sazbu DPH, výsledek se spočítá hned.</p>
        )}
      </div>
    </div>
  )
}
