'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { CheckCircle2, ArrowRight, Zap, Minus, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Link, getPathname } from '@/i18n/navigation'
import { PRICES, featureKeysFor, type Tier } from '@/lib/pricing'
import { COUNTRIES, LOCALE_DEFAULT_COUNTRY, type Locale } from '@/lib/countries'

interface Plan {
  id: Tier
  badge?: 'badgeStart' | 'badgePro'
  badgeColor?: string
  monthly: number
  annual: number
  accentColor: string
  cardClass: string
  btnClass: string
  checkColor: string
}

const plans: Plan[] = [
  {
    id: 'free',
    monthly: PRICES.free.monthly,
    annual: PRICES.free.annual,
    accentColor: 'text-slate-900',
    cardClass: 'border border-slate-200 bg-white shadow-sm',
    btnClass: 'border-2 border-slate-200 text-slate-700 hover:border-brand-soft hover:text-brand',
    checkColor: 'text-slate-400',
  },
  {
    id: 'start',
    badge: 'badgeStart',
    badgeColor: 'bg-green-600',
    monthly: PRICES.start.monthly,
    annual: PRICES.start.annual,
    accentColor: 'text-green-600',
    cardClass: 'border-2 border-green-500 bg-gradient-to-b from-green-50 to-white shadow-xl shadow-green-100',
    btnClass: 'bg-green-600 text-white hover:bg-green-700 shadow-lg shadow-green-200',
    checkColor: 'text-green-600',
  },
  {
    id: 'pro',
    badge: 'badgePro',
    badgeColor: 'bg-yellow-500',
    monthly: PRICES.pro.monthly,
    annual: PRICES.pro.annual,
    accentColor: 'text-yellow-600',
    cardClass: 'border-2 border-yellow-400 bg-gradient-to-b from-yellow-50 to-white shadow-xl shadow-yellow-100',
    btnClass: 'bg-yellow-500 text-slate-900 hover:bg-yellow-400 shadow-lg shadow-yellow-200',
    checkColor: 'text-yellow-600',
  },
]

// anchorId: na hlavní stránce už má id="pricing" obalující sekce, takže se tady nesmí opakovat.
export function PricingSection({ anchorId = 'pricing' }: { anchorId?: string | null } = {}) {
  const t = useTranslations('plans')
  const locale = useLocale() as Locale
  const formatLocale = COUNTRIES[LOCALE_DEFAULT_COUNTRY[locale]].formatLocale
  // Předplatné se platí v Kč; mimo češtinu to říkáme rovnou u ceny.
  const czk = (n: number) => locale === 'cs' ? `${n.toLocaleString('cs-CZ')}` : new Intl.NumberFormat(formatLocale).format(n)
  const [annual, setAnnual] = useState(false)
  const [loading, setLoading] = useState<string | null>(null)
  function handleUpgrade(plan: 'start' | 'pro') {
    const billing = annual ? 'annual' : 'monthly'
    setLoading(plan)
    // Always go through /checkout — it handles auth + Stripe redirect
    window.location.href = `${getPathname({ href: '/checkout', locale })}?plan=${plan}&billing=${billing}`
  }

  return (
    <section className="bg-white border-y border-slate-100 py-20" id={anchorId ?? undefined}>
      <div className="max-w-6xl mx-auto px-6">

        {/* Toggle */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1 bg-slate-100 rounded-full p-1">
            <button
              onClick={() => setAnnual(false)}
              className={cn(
                'text-sm font-medium px-5 py-1.5 rounded-full transition-all',
                !annual ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {t('monthly')}
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={cn(
                'text-sm font-medium px-5 py-1.5 rounded-full transition-all flex items-center gap-2',
                annual ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {t('annually')}
              <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                {t('annualSave')}
              </span>
            </button>
          </div>
        </div>

        {/* 3 cards — na desktopu sdílí řádky (cena, popis, funkce, tlačítko) přes subgrid, takže jsou stejně vysoké a řady lícují */}
        <div className="grid md:grid-cols-3 md:grid-rows-[auto_auto_1fr_auto] gap-5 md:gap-y-0">
          {plans.map(plan => {
            const price = annual ? plan.annual : plan.monthly
            const saving = plan.monthly > 0 ? (plan.monthly - plan.annual) * 12 : 0
            const name = t(`${plan.id}.name`)

            return (
              <div
                key={plan.id}
                className={cn('rounded-2xl p-7 flex flex-col relative md:grid md:grid-rows-subgrid md:row-span-4', plan.cardClass)}
              >
                {plan.badge && (
                  <div className={cn(
                    'absolute -top-3.5 left-1/2 -translate-x-1/2 text-white text-[10px] font-bold px-4 py-1 rounded-full flex items-center gap-1.5 whitespace-nowrap',
                    plan.badgeColor,
                  )}>
                    <Zap className="h-2.5 w-2.5" />
                    {t(plan.badge)}
                  </div>
                )}

                {/* Price */}
                <div className="mb-5">
                  <p className={cn('text-xs font-bold uppercase tracking-widest mb-3', plan.accentColor)}>
                    {name}
                  </p>
                  <div className="flex items-end gap-1">
                    <span className="text-4xl font-bold text-slate-900 tabular-nums">{czk(price)}</span>
                    <span className="text-lg font-bold text-slate-900 mb-0.5">{t('currency')}</span>
                    <span className="text-slate-400 mb-0.5 text-sm">{t('perMonth')}</span>
                  </div>
                  {plan.id === 'free' ? (
                    <p className="text-sm text-slate-400 mt-1.5">{t('foreverFree')}</p>
                  ) : annual && saving > 0 ? (
                    <p className="text-sm text-slate-400 mt-1.5">
                      {t('perYear', { amount: czk(price * 12) })} ·{' '}
                      <span className="text-emerald-600 font-medium">{t('youSave', { amount: czk(saving) })}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-slate-400 mt-1.5">
                      {t(`${plan.id}.subtitle`)}
                    </p>
                  )}
                </div>

                <p className="text-sm text-slate-500 leading-relaxed mb-6">{t(`${plan.id}.description`)}</p>

                {/* Features */}
                <ul className="space-y-2 text-sm mb-7 flex-1 md:content-start">
                  {featureKeysFor(plan.id, locale).map(f => (
                    <li key={f.key} className={cn('flex items-center gap-2', f.included ? 'text-slate-600' : 'text-slate-300')}>
                      {f.included
                        ? <CheckCircle2 className={cn('h-4 w-4 shrink-0', plan.checkColor)} />
                        : <Minus className="h-4 w-4 shrink-0 text-slate-200" />
                      }
                      {t(`features.${f.key}` as 'features.invoices')}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                {plan.id === 'free' ? (
                  <Link
                    href="/sign-up"
                    className={cn('flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition text-sm', plan.btnClass)}
                  >
                    {t('startFree')}
                  </Link>
                ) : (
                  <button
                    onClick={() => handleUpgrade(plan.id as 'start' | 'pro')}
                    disabled={loading === plan.id}
                    className={cn('flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition text-sm w-full disabled:opacity-70', plan.btnClass)}
                  >
                    {loading === plan.id
                      ? <><Loader2 className="h-4 w-4 animate-spin" /> {t('loading')}</>
                      : <>{t('choose', { plan: name })} <ArrowRight className="h-4 w-4" /></>
                    }
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <p className="text-center text-sm text-slate-400 mt-8 max-w-xl mx-auto leading-relaxed">
          {t('footnote')}
        </p>
        {locale !== 'cs' && (
          <p className="text-center text-sm text-slate-400 mt-2 max-w-xl mx-auto leading-relaxed">{t('currencyNote')}</p>
        )}

      </div>
    </section>
  )
}
