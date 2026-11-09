'use client'

import { useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { CheckCircle2, ArrowRight, Zap, Minus, Loader2, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Link, getPathname } from '@/i18n/navigation'
import { PRICES, featureKeysFor, type Tier } from '@/lib/pricing'
import { COUNTRIES, LOCALE_DEFAULT_COUNTRY, type Locale } from '@/lib/countries'
import { useSignedIn } from '@/lib/useSignedIn'
import { trackCheckoutStarted, trackMarketingCta } from '@/lib/analytics/product-events'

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
    accentColor: 'text-fk-ink',
    cardClass: 'border border-fk-line bg-fk-surface shadow-fk-card',
    btnClass: 'border-2 border-fk-line-strong text-fk-body hover:border-fk-accent-soft hover:text-fk-accent-strong',
    checkColor: 'text-fk-muted',
  },
  {
    id: 'start',
    badge: 'badgeStart',
    badgeColor: 'bg-green-700',
    monthly: PRICES.start.monthly,
    annual: PRICES.start.annual,
    // Text v zelené na světle zeleném podkladu potřebuje kontrast aspoň 4,5:1 (green-600 měl 3,2:1).
    accentColor: 'text-fk-accent',
    cardClass: 'border-2 border-green-500 bg-gradient-to-b from-green-50 to-white shadow-xl shadow-green-100',
    btnClass: 'bg-fk-accent text-white hover:bg-fk-accent-strong shadow-lg shadow-green-200',
    checkColor: 'text-green-600',
  },
  {
    id: 'pro',
    badge: 'badgePro',
    badgeColor: 'bg-yellow-500',
    monthly: PRICES.pro.monthly,
    annual: PRICES.pro.annual,
    accentColor: 'text-yellow-700',
    cardClass: 'border-2 border-yellow-400 bg-gradient-to-b from-yellow-50 to-white shadow-xl shadow-yellow-100',
    btnClass: 'bg-yellow-500 text-slate-900 hover:bg-yellow-400 shadow-lg shadow-yellow-200',
    checkColor: 'text-yellow-600',
  },
]

// The cards show only decisive, included benefits. The same pricing definitions
// supply the complete comparison below, including every excluded feature.
function keyBenefitsFor(tier: Tier, locale: string) {
  const keys: Record<Tier, string[]> = {
    free: ['invoices', 'clientsFree', 'pdfEmailQr', 'bankMatching', 'clientLink'],
    start: ['clients', 'currencies', 'expenses', 'cashflow', 'logo', 'accounting'],
    pro: ['clients', 'recurring', 'reminders', 'templates'],
  }
  return featureKeysFor(tier, locale).filter(feature => feature.included && keys[tier].includes(feature.key))
}

// anchorId: na hlavní stránce už má id="pricing" obalující sekce, takže se tady nesmí opakovat.
export function PricingSection({ anchorId = 'pricing' }: { anchorId?: string | null } = {}) {
  const t = useTranslations('plans')
  const locale = useLocale() as Locale
  const isSignedIn = useSignedIn()
  const formatLocale = COUNTRIES[LOCALE_DEFAULT_COUNTRY[locale]].formatLocale
  // Předplatné se platí v Kč; mimo češtinu to říkáme rovnou u ceny.
  const czk = (n: number) => locale === 'cs' ? `${n.toLocaleString('cs-CZ')}` : new Intl.NumberFormat(formatLocale).format(n)
  const [annual, setAnnual] = useState(false)
  const [loading, setLoading] = useState<string | null>(null)
  function handleUpgrade(plan: 'start' | 'pro') {
    const billing = annual ? 'annual' : 'monthly'
    trackMarketingCta('checkout', 'pricing', { locale, plan, billing })
    trackCheckoutStarted({ plan, billing, locale })
    setLoading(plan)
    // Always go through /checkout — it handles auth + Stripe redirect
    window.location.href = `${getPathname({ href: '/checkout', locale })}?plan=${plan}&billing=${billing}`
  }

  return (
    <section className="bg-fk-surface border-y border-fk-line py-20" id={anchorId ?? undefined}>
      <div className="max-w-6xl mx-auto px-6">

        {/* Toggle */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1 bg-fk-sunken rounded-full p-1">
            <button
              type="button"
              aria-pressed={!annual}
              onClick={() => setAnnual(false)}
              className={cn(
                'text-sm font-medium px-5 py-1.5 rounded-full transition-all',
                !annual ? 'bg-fk-surface text-fk-ink shadow-sm' : 'text-fk-muted hover:text-fk-body',
              )}
            >
              {t('monthly')}
            </button>
            <button
              type="button"
              aria-pressed={annual}
              onClick={() => setAnnual(true)}
              className={cn(
                'text-sm font-medium px-5 py-1.5 rounded-full transition-all flex items-center gap-2',
                annual ? 'bg-fk-surface text-fk-ink shadow-sm' : 'text-fk-muted hover:text-fk-body',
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
                    'absolute -top-3.5 left-1/2 -translate-x-1/2 text-slate-900 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1.5 whitespace-nowrap',
                    plan.id === 'start' && 'text-white',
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
                    <span className="text-4xl font-bold text-fk-ink tabular-nums">{czk(price)}</span>
                    <span className="text-lg font-bold text-fk-ink mb-0.5">{t('currency')}</span>
                    <span className="text-fk-muted mb-0.5 text-sm">{t('perMonth')}</span>
                  </div>
                  {plan.id === 'free' ? (
                    <p className="text-sm text-fk-muted mt-1.5">{t('foreverFree')}</p>
                  ) : annual && saving > 0 ? (
                    <p className="text-sm text-fk-muted mt-1.5">
                      {t('perYear', { amount: czk(price * 12) })} ·{' '}
                      <span className="text-emerald-700 font-medium">{t('youSave', { amount: czk(saving) })}</span>
                    </p>
                  ) : (
                    <p className="text-sm text-fk-muted mt-1.5">
                      {t(`${plan.id}.subtitle`)}
                    </p>
                  )}
                </div>

                <p className="text-sm text-fk-muted leading-relaxed mb-6">{t(`${plan.id}.description`)}</p>

                {/* Features */}
                <ul className="space-y-2 text-sm mb-7 flex-1 md:content-start">
                  {keyBenefitsFor(plan.id, locale).map(f => (
                    <li key={f.key} className="flex items-start gap-2 text-fk-body">
                      <CheckCircle2 aria-hidden className={cn('mt-0.5 h-4 w-4 shrink-0', plan.checkColor)} />
                      {t(`features.${f.key}` as 'features.invoices')}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                {plan.id === 'free' ? (
                  <Link
                    href={isSignedIn ? '/dashboard' : '/sign-up'}
                    onClick={() => trackMarketingCta(isSignedIn ? 'dashboard' : 'sign_up', 'pricing', { locale, plan: 'free' })}
                    className={cn('flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition text-sm', plan.btnClass)}
                  >
                    {isSignedIn ? t('dashboard') : t('startFree')}
                  </Link>
                ) : (
                  <button
                    type="button"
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

        <details className="group mt-10 rounded-fk-card border border-fk-line bg-fk-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-fk-ink-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-700 [&::-webkit-details-marker]:hidden">
            {t('compareAll')}
            <ChevronDown aria-hidden className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <div className="overflow-x-auto border-t border-fk-line">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <caption className="sr-only">{t('compareAll')}</caption>
              <thead>
                <tr className="bg-fk-sunken">
                  <th scope="col" className="p-4 font-semibold text-fk-body">{t('comparisonFeature')}</th>
                  {plans.map(plan => <th key={plan.id} scope="col" className="p-4 font-semibold text-fk-ink">{t(`${plan.id}.name`)}</th>)}
                </tr>
              </thead>
              <tbody>
                {featureKeysFor('start', locale).map((feature, index) => (
                  <tr key={feature.key} className="border-t border-fk-line">
                    <th scope="row" className="p-4 font-medium text-fk-body">
                      {feature.key === 'clients' ? t('comparisonClients') : t(`features.${feature.key}` as 'features.invoices')}
                    </th>
                    {plans.map(plan => {
                      const value = featureKeysFor(plan.id, locale)[index]
                      return (
                        <td key={plan.id} className="p-4 text-fk-body">
                          <span className="inline-flex items-center gap-2">
                            {value.included ? <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0 text-green-700" /> : <Minus aria-hidden className="h-4 w-4 shrink-0 text-fk-muted" />}
                            {feature.key === 'clients' ? t(`features.${value.key}` as 'features.invoices') : t(value.included ? 'included' : 'notIncluded')}
                          </span>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>

        <p className="text-center text-sm text-fk-muted mt-8 max-w-xl mx-auto leading-relaxed">
          {t('footnote')}
        </p>
        {locale !== 'cs' && (
          <p className="text-center text-sm text-fk-muted mt-2 max-w-xl mx-auto leading-relaxed">{t('currencyNote')}</p>
        )}

      </div>
    </section>
  )
}
