'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { CheckCircle2, X, Zap, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFormat } from '@/components/i18n/AppCountry'
import { trackCheckoutStarted, trackMarketingCta } from '@/lib/analytics/product-events'
import { isLocale } from '@/lib/countries'

// Ceny jsou v korunách — tak je účtuje Stripe; formát čísla podle země uživatele.
const PLANS = [
  { id: 'start', name: 'Start', monthly: 99, annual: 79, features: 'featuresStart' },
  { id: 'pro', name: 'Pro', monthly: 249, annual: 199, features: 'featuresPro' },
] as const

export function UpgradeButton() {
  const t = useTranslations('upgrade')
  const tc = useTranslations('common')
  const locale = useLocale()
  const { money0 } = useFormat()
  const czk = (n: number) => money0(n, 'CZK')
  const [open, setOpen] = useState(false)
  const [billing, setBilling] = useState<'annual' | 'monthly'>('monthly')
  const [selected, setSelected] = useState<'start' | 'pro'>('start')

  function go() {
    const eventLocale = isLocale(locale) ? locale : undefined
    trackMarketingCta('checkout', 'upgrade', { locale: eventLocale, plan: selected, billing })
    trackCheckoutStarted({ locale: eventLocale, plan: selected, billing })
    window.location.href = `${locale === 'cs' ? '' : `/${locale}`}/checkout?plan=${selected}&billing=${billing}`
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-sm bg-brand text-white px-4 py-2 rounded-lg hover:bg-brand-dark transition font-medium flex items-center gap-1.5"
      >
        <Zap className="h-3.5 w-3.5" />
        {t('button')}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{t('title')}</h2>
                <p className="text-sm text-slate-400">{t('subtitle')}</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label={tc('close')} className="text-slate-400 hover:text-slate-600 transition">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Billing toggle */}
            <div className="flex gap-2 mb-5 bg-slate-100 rounded-xl p-1">
              {(['monthly', 'annual'] as const).map(b => (
                <button
                  key={b}
                  onClick={() => setBilling(b)}
                  className={cn(
                    'flex-1 text-sm font-medium py-2 rounded-lg transition-all',
                    billing === b ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500',
                  )}
                >
                  {b === 'monthly' ? t('monthly') : (
                    <span className="flex items-center justify-center gap-1.5">
                      {t('annual')}
                      <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">−20 %</span>
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Plan cards */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              {PLANS.map(plan => {
                const price = billing === 'annual' ? plan.annual : plan.monthly
                const isSelected = selected === plan.id
                return (
                  <button
                    key={plan.id}
                    onClick={() => setSelected(plan.id)}
                    className={cn(
                      'rounded-xl border-2 p-4 text-left transition-all',
                      isSelected ? 'border-brand bg-brand-soft' : 'border-slate-200 bg-white hover:border-slate-300',
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={cn(
                        'text-xs font-bold uppercase tracking-wide',
                        isSelected ? 'text-brand' : 'text-slate-500',
                      )}>
                        {plan.name}
                      </span>
                      {isSelected && (
                        <span className="h-4 w-4 rounded-full flex items-center justify-center bg-brand">
                          <CheckCircle2 className="h-3 w-3 text-white" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-end gap-0.5">
                      <span className="text-2xl font-bold text-slate-900">{czk(price)}</span>
                      <span className="text-sm text-slate-400 mb-0.5">{t('perMonth')}</span>
                    </div>
                    {billing === 'annual' && (
                      <p className="text-[10px] text-slate-400 mt-1">{t('perYear', { amount: czk(price * 12) })}</p>
                    )}
                    <ul className="mt-3 space-y-1">
                      {(t.raw(plan.features) as string[]).slice(0, 3).map(f => (
                        <li key={f} className="text-[11px] text-slate-500 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-slate-400" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </button>
                )
              })}
            </div>

            {/* Summary + CTA */}
            <div className="bg-slate-50 rounded-xl p-4 mb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>{t('summary', { plan: selected === 'start' ? 'Start' : 'Pro', period: billing === 'annual' ? t('periodAnnual') : t('periodMonthly') })}</span>
                <span className="font-semibold text-slate-900">
                  {czk(billing === 'annual' ? (selected === 'start' ? 79 : 199) : (selected === 'start' ? 99 : 249))}{t('perMonth')}
                </span>
              </div>
              {billing === 'annual' && (
                <p className="text-xs text-emerald-600 mt-1">
                  {t('billedYearly', { amount: czk(selected === 'start' ? 79 * 12 : 199 * 12), saving: czk(selected === 'start' ? (99 - 79) * 12 : (249 - 199) * 12) })}
                </p>
              )}
            </div>

            <button
              onClick={go}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-white transition bg-brand hover:bg-brand-dark active:scale-[0.99]',
              )}
            >
              {t('continue')} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
