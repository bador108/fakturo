'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Calculator, Info } from 'lucide-react'
import { useFormat } from '@/components/i18n/AppCountry'
import { ProUpsell } from '@/components/ProUpsell'
import {
  FLAT_EXPENSE_OPTIONS, SITUATIONS, clampMonths, decisiveAmount, estimate, minimumAdvances, rulesFor,
  type Breakdown, type Situation,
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
  const [situation, setSituation] = useState<Situation>('main')
  const [months, setMonths] = useState('12')
  // Odkud jsou čísla ve vstupech: dosavadní stav (jen část roku), odhad na celý rok, nebo ruční zadání.
  const [mode, setMode] = useState<'actual' | 'projection' | 'custom'>(initialProjected ? 'projection' : 'actual')

  const monthCount = clampMonths(parseAmount(months) || 12)
  const result = useMemo(() => {
    const inc = parseAmount(income)
    return { inc, ...estimate(inc, parseAmount(expenses), flatPct, vatPayer, rules, { situation, months: monthCount }) }
  }, [income, expenses, flatPct, vatPayer, rules, situation, monthCount])

  const labelFor = (key: string) =>
    key === 'actual' ? t('cz.actualLabel') : key === 'flatExp' ? t('cz.flatExpLabel', { pct: flatPct }) : t('cz.flatTaxLabel', { band: result.flatTax.band ?? 1 })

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

  const setActual = () => { setIncome(String(data.incomePaid)); setExpenses(String(data.expenses)); setMode('actual') }
  const setProjection = () => { setIncome(String(Math.round(data.incomePaid / yearFraction))); setExpenses(String(Math.round(data.expenses / yearFraction))); setMode('projection') }
  const monthly = Math.round(result.best.total / monthCount)
  const share = result.inc > 0 ? Math.round((result.best.total / result.inc) * 100) : 0
  // Poměr k příjmům dává smysl jen u příjmů za celý rok; dosavadní stav je jen část roku, pojistné ale roční.
  const lowestKeys = result.options.filter(o => o.total === result.best.total).map(o => o.key)
  const bestLabel = lowestKeys.length === 2 && lowestKeys.includes('actual') && lowestKeys.includes('flatExp') ? t('cz.tieLabel') : labelFor(result.best.key)
  const bestBreakdown = result.best.key === 'flatExp' ? result.flatExp : result.actual
  const minimumDriven = result.best.key === 'flatTax' || bestBreakdown.socialAtMin || bestBreakdown.healthAtMin
  const partialYear = mode === 'actual' && yearFraction < 1 && minimumDriven
  const advances = minimumAdvances(rules)
  const showAdvances = situation === 'main' && monthCount === 12 && result.best.key !== 'flatTax' && bestBreakdown.socialAtMin && bestBreakdown.healthAtMin
  const finalMinimum = bestBreakdown.social + bestBreakdown.health
  const showMinimumExplain = result.best.key !== 'flatTax' && (bestBreakdown.socialAtMin || bestBreakdown.healthAtMin)
  const focusSituation = () => {
    const el = document.getElementById('tax-situation')
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
    el.focus()
  }
  const modeButton = (active: boolean) =>
    `rounded-md border px-2.5 py-1 transition ${active ? 'border-slate-800 bg-slate-900 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`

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
            {bestLabel}
            {result.inc > 0 && !partialYear && <> · {t('cz.share', { share })}</>}
            {result.inc > 0 && <> · {t.rich('cz.setAside', { amount: fmt(monthly), b: chunks => <strong className="text-slate-800">{chunks}</strong> })}</>}
          </p>
          {showMinimumExplain && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-600 leading-relaxed">
              <p>
                {result.tieAtMinimum && result.actual.profit !== result.flatExp.profit
                  ? t('cz.minimumExplainTie', {
                    actualProfit: fmt(result.actual.profit),
                    flatProfit: fmt(result.flatExp.profit),
                    tax: fmt(bestBreakdown.incomeTax),
                    credit: fmt(rules.taxpayerCredit),
                    social: fmt(bestBreakdown.social),
                    health: fmt(bestBreakdown.health),
                    insurance: fmt(finalMinimum),
                  })
                  : bestBreakdown.incomeTax === 0
                    ? t('cz.minimumExplain', {
                      profit: fmt(bestBreakdown.profit),
                      tax: fmt(bestBreakdown.incomeTax),
                      credit: fmt(rules.taxpayerCredit),
                      social: fmt(bestBreakdown.social),
                      health: fmt(bestBreakdown.health),
                      insurance: fmt(finalMinimum),
                    })
                    : t('cz.minimumExplainTaxed', {
                      profit: fmt(bestBreakdown.profit),
                      tax: fmt(bestBreakdown.incomeTax),
                      insurance: fmt(finalMinimum),
                    })}
                {situation === 'starting' ? <> {t('cz.minimumExplainStarting')}</> : null}
              </p>
              <p className="mt-2">
                {t('cz.minimumSecondaryHint')}{' '}
                <button
                  type="button"
                  onClick={focusSituation}
                  className="font-medium text-slate-800 underline underline-offset-2 hover:text-slate-950"
                >
                  {t('cz.minimumSecondaryAction')}
                </button>
              </p>
            </div>
          )}
          {result.tie && result.tieAtMinimum && (
            <p className="mt-3 text-xs text-slate-500 leading-relaxed">{t('cz.tieMinimum')}</p>
          )}
          {partialYear && result.inc > 0 && (
            <p className="mt-3 text-xs text-slate-500 leading-relaxed">{t('cz.partialYearNote')}</p>
          )}
          {data.incomePending > 0 && (
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500 leading-relaxed">
              {t.rich('cz.pendingNote', { amount: fmt(data.incomePending), b: chunks => <strong className="text-slate-700">{chunks}</strong> })}
            </p>
          )}
        </div>
        {showAdvances && (
          <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-5 text-xs text-slate-500 leading-relaxed shadow-sm">
            <p className="font-medium text-slate-700">{t('cz.advancesTitle')}</p>
            <p className="mt-1">
              {t('cz.advancesNote', {
                social: fmt(advances.social), health: fmt(advances.health), total: fmt(advances.total),
                final: fmt(finalMinimum), diff: fmt(advances.total - finalMinimum), refund: fmt(advances.socialRefundH1),
                h1: fmt(rules.social.minAdvances[0].amount), h2: fmt(rules.social.minMonthly), healthMonthly: fmt(rules.health.minMonthly), year,
              })}
            </p>
          </div>
        )}
        </div>
        <div className="min-w-0 space-y-6 xl:order-1">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-800">{t('inputs')}</h2>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={setActual} aria-pressed={mode === 'actual'} className={modeButton(mode === 'actual')}>{t('actual')}</button>
              <button type="button" onClick={setProjection} aria-pressed={mode === 'projection'} className={modeButton(mode === 'projection')}>{t('projection')}</button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              label={t('cz.income')}
              value={income}
              onChange={v => { setIncome(v); setMode('custom') }}
              hint={t('cz.incomeHint', { year, count: data.paidCount, paid: fmt(data.incomePaid), pending: fmt(data.incomePending) })}
            />
            <NumberField
              label={t('cz.expenses')}
              value={expenses}
              onChange={v => { setExpenses(v); setMode('custom') }}
              hint={t('cz.expensesHint', { year, count: data.expenseCount, amount: fmt(data.expenses) })}
            />
            <div>
              <label htmlFor="tax-situation" className="block text-xs font-medium text-slate-600 mb-1">{t('cz.situation')}</label>
              <select
                id="tax-situation"
                value={situation}
                onChange={e => setSituation(e.target.value as Situation)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              >
                {SITUATIONS.map(s => <option key={s} value={s}>{t(`cz.situations.${s}`)}</option>)}
              </select>
              <p className="text-xs text-slate-400 mt-1">
                {t(`cz.situationHints.${situation}`, {
                  startingMin: fmt(rules.social.startingMinMonthly),
                  decisive: fmt(decisiveAmount(rules, monthCount)),
                  secondaryMin: fmt(rules.social.secondaryMinMonthly),
                })}
              </p>
            </div>
            <div>
              <label htmlFor="tax-months" className="block text-xs font-medium text-slate-600 mb-1">{t('cz.months', { year })}</label>
              <input
                id="tax-months"
                type="number"
                min={1}
                max={12}
                inputMode="numeric"
                value={months}
                onChange={e => setMonths(e.target.value)}
                onBlur={() => setMonths(String(monthCount))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <p className="text-xs text-slate-400 mt-1">{t('cz.monthsHint')}</p>
            </div>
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
          {(result.actual.socialExempt || result.flatExp.socialExempt) && (
            <p className="px-5 py-3 text-xs text-slate-400 border-t border-slate-100">{t('cz.socialExempt', { amount: fmt(decisiveAmount(rules, monthCount)) })}</p>
          )}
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
          <p>{t('cz.rates', { year: rules.year, threshold: fmt(rules.higherTaxThreshold), credit: fmt(rules.taxpayerCredit), socialMinH1: fmt(rules.social.minAdvances[0].amount), socialMin: fmt(rules.social.minMonthly), healthMin: fmt(rules.health.minMonthly) })}</p>
          <p>{t('cz.basis', { year })}</p>
        </div>
        </div>
      </div>
    </div>
  )
}
