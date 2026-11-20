'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Calculator, Info } from 'lucide-react'
import { useFormat } from '@/components/i18n/AppCountry'
import { ProUpsell } from '@/components/ProUpsell'
import {
  FLAT_EXPENSE_OPTIONS, calcBreakdown, calcFlatTax, flatExpenses, rulesFor, type Breakdown,
} from '@/lib/taxEstimate'

interface TaxData {
  incomePaid: number
  incomePending: number
  paidCount: number
  expenses: number
  expenseCount: number
  skippedForeign: number
  vatPayer: boolean
}

interface Props {
  isPaidPlan: boolean
  year: number
  yearFraction: number
  data: TaxData | null
}

function parseAmount(v: string): number {
  const n = Number(v.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

function NumberField({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <div className="relative">
        <input
          inputMode="decimal"
          value={value}
          onChange={e => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">Kč</span>
      </div>
      {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
    </div>
  )
}

export function TaxEstimateClient({ isPaidPlan, year, yearFraction, data }: Props) {
  const t = useTranslations('taxEstimate')
  const { money0 } = useFormat()
  const fmt = (n: number) => money0(n, 'CZK')
  const { rules, exact } = rulesFor(year)

  const initialProjected = yearFraction >= 0.25
  const scale = (n: number) => Math.round(initialProjected ? n / yearFraction : n)

  const [income, setIncome] = useState(String(data ? scale(data.incomePaid) : 0))
  const [expenses, setExpenses] = useState(String(data ? scale(data.expenses) : 0))
  const [flatPct, setFlatPct] = useState(60)
  const [vatPayer, setVatPayer] = useState(data?.vatPayer ?? false)

  const result = useMemo(() => {
    const inc = parseAmount(income)
    const actual = calcBreakdown(inc, parseAmount(expenses), rules)
    const flatExp = calcBreakdown(inc, flatExpenses(inc, flatPct), rules)
    const flatTax = calcFlatTax(inc, vatPayer, flatPct, rules)
    const options: { key: string; label: string; total: number }[] = [
      { key: 'actual', label: t('cz.actualLabel'), total: actual.total },
      { key: 'flatExp', label: t('cz.flatExpLabel', { pct: flatPct }), total: flatExp.total },
    ]
    if (flatTax.eligible) options.push({ key: 'flatTax', label: t('cz.flatTaxLabel', { band: flatTax.band ?? 1 }), total: flatTax.yearly })
    const best = options.reduce((a, b) => (b.total < a.total ? b : a))
    return { inc, actual, flatExp, flatTax, options, best }
  }, [income, expenses, flatPct, vatPayer, rules, t])

  if (!isPaidPlan || !data) {
    return (
      <div className="space-y-6 max-w-page">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitleFree')}</p>
        </div>
        <ProUpsell
          title={t('upsellTitle')}
          description={t('upsellText')}
          minPlan="start"
        />
      </div>
    )
  }

  const setActual = () => { setIncome(String(data.incomePaid)); setExpenses(String(data.expenses)) }
  const setProjection = () => { setIncome(String(Math.round(data.incomePaid / yearFraction))); setExpenses(String(Math.round(data.expenses / yearFraction))) }
  const monthly = Math.round(result.best.total / 12)
  const share = result.inc > 0 ? Math.round((result.best.total / result.inc) * 100) : 0

  const rows: { label: string; pick: (b: Breakdown) => number; total?: boolean }[] = [
    { label: t('cz.rowExpenses'), pick: b => b.expenses },
    { label: t('cz.rowProfit'), pick: b => b.profit },
    { label: t('cz.rowIncomeTax'), pick: b => b.incomeTax },
    { label: t('cz.rowSocial'), pick: b => b.social },
    { label: t('cz.rowHealth'), pick: b => b.health },
    { label: t('cz.rowTotal'), pick: b => b.total, total: true },
  ]

  return (
    <div className="space-y-6 max-w-page">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
        <p className="text-sm text-slate-400 mt-0.5">{t('subtitle', { year })}</p>
      </div>

      <div className="flex gap-3 rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-3 text-sm text-amber-800">
        <Info className="h-4 w-4 mt-0.5 shrink-0" />
        <p>{t('cz.disclaimer')}</p>
      </div>

      {!exact && (
        <p className="text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
          {t('olderRules', { year, rulesYear: rules.year })}
        </p>
      )}

      {/* Na širokém monitoru výsledek připnutý vpravo, na mobilu velké číslo hned nahoře. */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="xl:order-2 xl:sticky xl:top-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Calculator className="h-4 w-4" />
            {t('cz.lowest')}
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{fmt(result.best.total)}</p>
          <p className="mt-1 text-sm text-slate-500">
            {result.best.label}
            {result.inc > 0 && <> · {t('cz.share', { share })} · {t.rich('cz.setAside', { amount: fmt(monthly), b: chunks => <strong className="text-slate-800">{chunks}</strong> })}</>}
          </p>
        </div>
        </div>
        <div className="min-w-0 space-y-6 xl:order-1">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-800">{t('inputs')}</h2>
            <div className="flex gap-2 text-xs">
              <button onClick={setActual} className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-50 transition">{t('actual')}</button>
              <button onClick={setProjection} className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-50 transition">{t('projection')}</button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              label={t('cz.income')}
              value={income}
              onChange={setIncome}
              hint={t('cz.incomeHint', { year, count: data.paidCount, paid: fmt(data.incomePaid), pending: fmt(data.incomePending) })}
            />
            <NumberField
              label={t('cz.expenses')}
              value={expenses}
              onChange={setExpenses}
              hint={t('cz.expensesHint', { year, count: data.expenseCount, amount: fmt(data.expenses) })}
            />
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('cz.flatExpenses')}</label>
              <select
                value={flatPct}
                onChange={e => setFlatPct(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              >
                {FLAT_EXPENSE_OPTIONS.map(o => <option key={o.pct} value={o.pct}>{t(`cz.flatOptions.${o.pct}`)}</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer self-end pb-2">
              <input type="checkbox" checked={vatPayer} onChange={e => setVatPayer(e.target.checked)} className="rounded border-slate-300 text-brand" />
              {t('cz.vatPayer')}
            </label>
          </div>

          {data.skippedForeign > 0 && (
            <p className="text-xs text-slate-400">
              {t('cz.skippedForeign', { count: data.skippedForeign })}
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                <th className="px-5 py-3 font-medium" />
                <th className="px-3 py-3 font-medium text-right">{t('cz.colActual')}</th>
                <th className="px-3 py-3 font-medium text-right">{t('cz.colFlat', { pct: flatPct })}</th>
                <th className="px-5 py-3 font-medium text-right">{t('cz.colFlatTax')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const isTotal = Boolean(row.total)
                return (
                  <tr key={row.label} className={isTotal ? 'font-semibold text-slate-900 border-t border-slate-100' : 'text-slate-600'}>
                    <td className="px-5 py-2.5">{row.label}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(row.pick(result.actual))}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{fmt(row.pick(result.flatExp))}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">
                      {isTotal ? (result.flatTax.eligible ? fmt(result.flatTax.yearly) : t('cz.notEligible')) : ''}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!result.flatTax.eligible && result.flatTax.reason && (
            <p className="px-5 py-3 text-xs text-slate-400 border-t border-slate-100">{t(`cz.reasons.${result.flatTax.reason}`)}</p>
          )}
          {result.flatTax.eligible && (
            <p className="px-5 py-3 text-xs text-slate-400 border-t border-slate-100">
              {t('cz.flatTaxNote', { amount: fmt(result.flatTax.yearly / 12) })}
              {result.flatTax.reason === 'band2' && <> {t('cz.reasons.band2')}</>}
            </p>
          )}
        </div>

        <div className="text-xs text-slate-400 leading-relaxed space-y-1 pb-6">
          <p>{t('cz.rates', { year: rules.year, threshold: fmt(rules.higherTaxThreshold), credit: fmt(rules.taxpayerCredit), socialMin: fmt(rules.social.minMonthly), healthMin: fmt(rules.health.minMonthly) })}</p>
          <p>{t('cz.basis')}</p>
        </div>
        </div>
      </div>
    </div>
  )
}
