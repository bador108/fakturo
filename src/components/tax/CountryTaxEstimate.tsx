'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Calculator, Info } from 'lucide-react'
import { useAppCountry } from '@/components/i18n/AppCountry'
import { defaultOptions, taxModuleFor } from '@/lib/tax'
import type { Locale } from '@/lib/countries'
import type { TaxData } from './types'
import { TaxNumberField, parseAmount } from './TaxNumberField'

interface Props {
  year: number
  yearFraction: number
  data: TaxData
}

// Odhad daně a odvodů podle pravidel země uživatele (mimo Česko). Model a sazby v lib/tax.
export function CountryTaxEstimate({ year, yearFraction, data }: Props) {
  const t = useTranslations('taxEstimate')
  const locale = useLocale() as Locale
  const country = useAppCountry()
  const tax = taxModuleFor(country.code)!
  const fmt = useMemo(() => {
    const f = new Intl.NumberFormat(country.formatLocale, { style: 'currency', currency: country.currency, maximumFractionDigits: 0 })
    return (n: number) => f.format(n)
  }, [country])
  const countryName = new Intl.DisplayNames([locale], { type: 'region' }).of(country.code) ?? country.code

  const projected = yearFraction >= 0.25
  const scale = (n: number) => Math.round(projected ? n / yearFraction : n)
  const [income, setIncome] = useState(String(scale(data.incomePaid)))
  const [expenses, setExpenses] = useState(String(scale(data.expenses)))
  const [options, setOptions] = useState<Record<string, string>>(() => defaultOptions(tax))

  const res = useMemo(
    () => tax.estimate({ income: parseAmount(income), expenses: parseAmount(expenses), options }),
    [tax, income, expenses, options],
  )
  const inc = parseAmount(income)
  const share = inc > 0 ? Math.round((res.total / inc) * 100) : 0
  const ignoresExpenses = tax.ignoresExpenses?.(options) ?? false
  // Klíče voleb a poznámek jsou dynamické podle země — typově je překlad nezná
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string

  return (
    <div className="space-y-6 max-w-page">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
        <p className="text-sm text-slate-400 mt-0.5">{t('subtitle', { year })}</p>
      </div>

      <div className="flex gap-3 rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-3 text-sm text-amber-800">
        <Info className="h-4 w-4 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <p>{t('disclaimer')}</p>
          <p className="text-amber-700/80">{t('rulesFor', { country: countryName, year: tax.year })}</p>
          {year !== tax.year && <p className="text-amber-700/80">{t('olderRules', { year, rulesYear: tax.year })}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
        <div className="xl:order-2 xl:sticky xl:top-6">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Calculator className="h-4 w-4" />
              {t('resultLabel')}
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{fmt(res.total)}</p>
            {inc > 0 && (
              <p className="mt-1 text-sm text-slate-500">
                {t('perIncome', { share })} · {t('setAside', { amount: fmt(res.total / 12) })}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-6 xl:order-1">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-800">{t('inputs')}</h2>
              <div className="flex gap-2 text-xs">
                <button onClick={() => { setIncome(String(data.incomePaid)); setExpenses(String(data.expenses)) }} className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-50 transition">{t('actual')}</button>
                <button onClick={() => { setIncome(String(Math.round(data.incomePaid / yearFraction))); setExpenses(String(Math.round(data.expenses / yearFraction))) }} className="rounded-md border border-slate-200 px-2.5 py-1 text-slate-600 hover:bg-slate-50 transition">{t('projection')}</button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TaxNumberField
                label={t('income')}
                value={income}
                onChange={setIncome}
                currency={country.currency}
                hint={t('incomeHint', { year, count: data.paidCount, paid: fmt(data.incomePaid), pending: fmt(data.incomePending) })}
              />
              <TaxNumberField
                label={t('expenses')}
                value={expenses}
                onChange={setExpenses}
                currency={country.currency}
                disabled={ignoresExpenses}
                hint={ignoresExpenses ? t('expensesIgnored') : t('expensesHint', { year, count: data.expenseCount, amount: fmt(data.expenses) })}
              />
              {(tax.options ?? []).map(o => (
                <div key={o.key}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">{tk(`options.${country.code}.${o.key}.label`)}</label>
                  <select
                    value={options[o.key]}
                    onChange={e => setOptions(prev => ({ ...prev, [o.key]: e.target.value }))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
                  >
                    {o.values.map(v => <option key={v} value={v}>{tk(`options.${country.code}.${o.key}.values.${v}`)}</option>)}
                  </select>
                </div>
              ))}
            </div>

            {data.skippedForeign > 0 && (
              <p className="text-xs text-slate-400">{t('skippedForeign', { currency: country.currency, count: data.skippedForeign })}</p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                <tr className="text-slate-600">
                  <td className="px-5 py-2.5">{t('profit')}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">{fmt(res.profit)}</td>
                </tr>
                {res.lines.map(l => (
                  <tr key={l.key} className="text-slate-600">
                    <td className="px-5 py-2.5">{t(`lines.${l.key}`)}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{fmt(l.amount)}</td>
                  </tr>
                ))}
                <tr className="font-semibold text-slate-900 border-t border-slate-100">
                  <td className="px-5 py-2.5">{t('total')}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">{fmt(res.total)}</td>
                </tr>
              </tbody>
            </table>
            {res.outOfScope && (
              <p className="px-5 py-3 text-xs text-amber-700 border-t border-slate-100">{tk(`notes.${res.outOfScope}`)}</p>
            )}
          </div>

          <div className="text-xs text-slate-400 leading-relaxed space-y-1.5 pb-6">
            {tax.notes.map(n => <p key={n}>{tk(`notes.${n}`)}</p>)}
            <p className="pt-1">
              {t('sources')}:{' '}
              {tax.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && ' · '}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-slate-300 underline-offset-2 hover:text-slate-600">{s.label}</a>
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
