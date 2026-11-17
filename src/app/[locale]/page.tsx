import React from 'react'
import { Check } from 'lucide-react'
import type { Metadata } from 'next'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { OG_IMAGE, alternates, localeCountry, localizedPath } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { demoAmount, formatMoney } from '@/lib/money'
import { PricingSection } from '@/components/PricingSection'
import { AuthLink, HeroAuthLinks } from '@/components/home/HomeAuthLinks'
import { SiteNav } from '@/components/layout/SiteNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { JsonLd } from '@/components/seo/JsonLd'
import { ProductLinks } from '@/components/seo/ProductLinks'
import { HomeGuidesCs } from '@/components/home/HomeGuidesCs'
import { HomeGuidesEn } from '@/components/home/HomeGuidesEn'
import { ProMonthOffer } from '@/components/home/ProMonthOffer'
import { PhoneDemo } from '@/components/phone-demo/PhoneDemo'
import { AppDemo } from '@/components/app-demo/AppDemo'
import { Reveal } from '@/components/Reveal'
import { IntlScope } from '@/components/i18n/IntlScope'
import { PUBLIC_NAMESPACES } from '@/i18n/scopes'
import { FEATURES } from '@/lib/pricing'
import { ORGANIZATION_ID, SITE_URL, SOFTWARE_ID, planOffers, organizationJsonLd } from '@/lib/seo/product'
import { FAKTUROID_PRICING, IDOKLAD_PRICING } from '@/lib/blog/sources'
import { FK } from '@/lib/design/tokens'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'home' })
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: alternates(locale, '/'),
    openGraph: { title: t('ogTitle'), description: t('metaDescription'), url: localizedPath(locale, '/'), siteName: 'Fakturo', type: 'website', images: [OG_IMAGE] },
  }
}

// Stránka je statická a jednou za den se přegeneruje (kvůli roku v patičce).
export const revalidate = 86400
// Jen jazyky z generateStaticParams v layoutu. Boti na /wp-login.php apod. (middleware cesty s tečkou
// přeskakuje) by jinak spustili render s neplatným jazykem a next-intl by sáhl na hlavičky → 500.
export const dynamicParams = false

// Barvy z jednotné sady vzhledu (src/lib/design/tokens.ts), stejné jako v generátoru a ceníku.
const C = {
  bg: FK.surface, bgSoft: FK.sunken, bgDark: FK.ink,
  fg: FK.ink, fg2: FK.ink2,
  muted: FK.muted, muted2: FK.subtle,
  border: FK.line, borderStrong: FK.lineStrong,
  // Text a tlačítka v brand zelené musí mít na bílé kontrast aspoň 4,5:1 (#16a34a měl jen 3,3:1).
  primary: FK.accent, primaryDark: FK.accentStrong, primarySoft: FK.accentSoft,
  green: '#16a34a', greenSoft: '#dcfce7',
  gold: '#EAB308', goldDark: '#A16207', goldSoft: '#FEF9C3',
}
const disp = { letterSpacing: -2, fontWeight: 600 }
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }
const pageStyle: React.CSSProperties = {
  background: FK.canvas, color: C.fg,
  fontFamily: "var(--font-dm-sans), -apple-system, system-ui, sans-serif",
  width: '100%', minHeight: '100%', WebkitFontSmoothing: 'antialiased',
  position: 'relative',
}
const meshBg: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
  background: [
    `radial-gradient(900px 700px at 10% 0%, ${C.primary}22, transparent 62%)`,
    `radial-gradient(820px 640px at 100% 10%, ${C.gold}1c, transparent 60%)`,
    `radial-gradient(760px 620px at 90% 90%, ${C.primary}1e, transparent 58%)`,
    `radial-gradient(700px 580px at 0% 85%, ${C.fg}14, transparent 58%)`,
    `radial-gradient(1000px 800px at 50% 45%, ${C.primary}0a, transparent 65%)`,
  ].join(', '),
}

type Item = { title: string; text: string }

// Ukázkové částky v měně země daného jazyka (Kč, $, €…), aby příklad působil místně.
function useDemoMoney() {
  const country = localeCountry(useLocale() as Locale)
  return (czk: number) => formatMoney(demoAmount(czk, country.currency), country.currency, country.formatLocale)
}

function CheckIcon({ small }: { small?: boolean }) {
  const s = small ? 14 : 16
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="8" cy="8" r="8" fill={C.greenSoft} />
      <path d="M5 8L7 10L11 6" stroke={C.green} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const heroPrimaryStyle: React.CSSProperties = { background: C.primary, color: C.bg, padding: '14px 24px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', boxShadow: `inset 0 1px 0 rgba(255,255,255,0.15), 0 8px 20px ${C.primary}40` }
const ctaPrimaryStyle: React.CSSProperties = { background: C.bg, color: C.fg, padding: '14px 26px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-block' }

function Hero() {
  const t = useTranslations('home')
  return (
    <section style={{ padding: '88px 0 64px', position: 'relative', overflow: 'hidden' }}>
      <div style={{
        position: 'absolute', top: -180, left: '50%', transform: 'translateX(-50%)',
        width: 900, height: 560, pointerEvents: 'none',
        background: `radial-gradient(closest-side, ${C.primary}28, transparent 72%)`,
      }} />
      <div style={{ ...cont, textAlign: 'center', position: 'relative' }}>
        <h1 style={{ ...disp, fontSize: 'clamp(2.5rem, 5.5vw, 4.75rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 auto 24px', maxWidth: 900 }}>
          {t('heroTitleA')}<br /><span style={{ color: C.primary }}>{t('heroTitleAccent')}</span>{t('heroTitleB')}
        </h1>
        <p style={{ fontSize: 19, lineHeight: 1.55, color: C.muted, margin: '0 auto 36px', maxWidth: 580 }}>
          {t('heroText')}
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap' }}>
          <HeroAuthLinks primaryStyle={heroPrimaryStyle} secondaryStyle={{ background: C.bg, color: C.fg, border: `1.5px solid ${C.borderStrong}`, padding: '13px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }} generatorLabel={t('heroCta')} accountLabel={t('heroSecondary')} dashboardLabel={t('toDashboard')} />
        </div>
        <div style={{ display: 'inline-flex', gap: 24, fontSize: 13, color: C.muted, fontWeight: 500, flexWrap: 'wrap', justifyContent: 'center' }}>
          {(t.raw('heroBadges') as string[]).map(b => (
            <span key={b} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><CheckIcon small /> {b}</span>
          ))}
        </div>
      </div>
    </section>
  )
}

function FeatureRow({ tag, title, text, reverse, extra, children }: { tag:string; title:string; text:string; reverse?:boolean; extra?:React.ReactNode; children:React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[5fr_6fr] gap-8 md:gap-16" style={{ alignItems: 'center', padding: '64px 0', borderBottom: `1px solid ${C.border}` }}>
      <div style={{ order: reverse ? 2 : 1 }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{tag}</div>
        <h3 style={{ ...disp, fontSize: 40, margin: 0, marginBottom: 16, lineHeight: 1.1, letterSpacing: -1.5 }}>{title}</h3>
        <p style={{ fontSize: 17, lineHeight: 1.55, color: C.muted, margin: 0, marginBottom: extra ? 20 : 24, maxWidth: 460 }}>{text}</p>
        {extra}
      </div>
      <div aria-hidden data-nosnippet="" style={{ order: reverse ? 1 : 2 }}>{children}</div>
    </div>
  )
}

function BankDetails() {
  const t = useTranslations('home')
  const steps = t.raw('rowBankSteps') as { title: string; text: string }[]
  return (
    <div style={{ maxWidth: 460 }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 999, background: C.greenSoft, color: C.green, fontSize: 13, fontWeight: 600 }}>
        <Check size={14} strokeWidth={2.75} aria-hidden />
        {t('rowBankBadge')}
      </div>
      <ol style={{ listStyle: 'none', padding: 0, margin: '22px 0 0' }}>
        {steps.map((step, i) => (
          <li key={step.title} style={{ display: 'flex', gap: 14, marginBottom: 16, alignItems: 'flex-start' }}>
            <span style={{ width: 28, height: 28, borderRadius: 999, border: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, color: C.fg, flexShrink: 0 }}>{i + 1}</span>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.fg, lineHeight: 1.3 }}>{step.title}</div>
              <div style={{ fontSize: 13, color: C.muted, marginTop: 2, lineHeight: 1.4 }}>{step.text}</div>
            </div>
          </li>
        ))}
      </ol>
      <p style={{ borderLeft: `3px solid ${C.greenSoft}`, padding: '4px 0 4px 14px', fontSize: 13, color: C.muted, lineHeight: 1.5, margin: '8px 0 0' }}>
        {t('rowBankNote')}
      </p>
    </div>
  )
}

function InvoiceMock() {
  const t = useTranslations('demo')
  const money = useDemoMoney()
  const items: [string, number][] = [[t('item1'), 20000], [t('item2'), 4000], [t('item3'), 850]]
  return (
    <div style={{ background: C.bg, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: '0 12px 32px rgba(15,15,30,0.06)', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
        <div><div style={{ fontSize: 11, color: C.muted, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>{t('invoice')}</div><div style={{ fontSize: 22, fontWeight: 700 }}>2026/042</div></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
        <div><div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>{t('supplier')}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{t('supplierName')}</div><div style={{ fontSize: 12, color: C.muted }}>{t('companyId', { id: '12345678' })}</div></div>
        <div><div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>{t('customer')}</div><div style={{ fontSize: 13, fontWeight: 600 }}>{t('customerName')}</div><div style={{ fontSize: 12, color: C.muted }}>{t('companyId', { id: '87654321' })}</div></div>
      </div>
      <div style={{ marginBottom: 16 }}>
        {items.map(([k, v], i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13 }}>
            <span style={{ color: C.fg2 }}>{k}</span><span style={{ fontWeight: 500 }}>{money(v)}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: C.primarySoft, borderRadius: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{t('total')}</span>
        <span style={{ fontSize: 22, fontWeight: 700, color: C.primary, letterSpacing: -0.5 }}>{money(24850)}</span>
      </div>
    </div>
  )
}

function BankMock() {
  const t = useTranslations('demo')
  const tc = useTranslations('common')
  const locale = useLocale()
  const money = useDemoMoney()
  const matches = [
    { name: t('customerName'), number: '2026/042', date: '2026-11-10', amount: 24850 },
    { name: t('payer2'), number: '2026/040', date: '2026-11-07', amount: 7600 },
  ]
  const banks = ['Fio banka', 'ČSOB', 'Komerční banka', 'Česká spořitelna', 'Raiffeisenbank', 'Air Bank', 'mBank', 'UniCredit', 'Moneta']
  return (
    <div style={{ background: C.bg, borderRadius: 16, border: `1px solid ${C.border}`, boxShadow: '0 12px 32px rgba(15,15,30,0.06)', padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ width: 8, height: 8, borderRadius: 999, background: C.green, display: 'block' }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: C.fg }}>{t('matchingTitle')}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 10, border: `1px dashed ${C.borderStrong}`, marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: C.muted }}>{t('statementLabel')}</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: C.fg, display: 'flex', alignItems: 'center', gap: 4 }}>
          {t('statementFile')}
          <Check size={14} strokeWidth={2.75} color={C.green} aria-hidden />
        </span>
      </div>
      {locale === 'cs' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {banks.map(b => (
            <span key={b} style={{ fontSize: 11, color: C.muted, background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 999, padding: '3px 8px' }}>{b}</span>
          ))}
        </div>
      )}
      <p style={{ fontSize: 13, color: C.fg2, margin: '0 0 12px' }}>
        {t('loadedSummary', { transactions: 3, invoices: 2 })}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
        {matches.map(m => (
          <div key={m.number} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, background: C.greenSoft, border: '1px solid #bbf7d0' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</div>
              <div style={{ fontSize: 11, color: C.muted }}>#{m.number} · {m.date}</div>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: C.green }}>{money(m.amount)}</div>
              <div style={{ fontSize: 11, color: C.green, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
                <Check size={11} strokeWidth={2.75} aria-hidden />
                {t('amountMatch')}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: C.primary, color: C.bg, fontSize: 13, fontWeight: 600, padding: '10px 16px', borderRadius: 10 }}>
          <Check size={14} strokeWidth={2.75} aria-hidden />
          {t('markPaid', { count: 2 })}
        </span>
        <span style={{ fontSize: 13, color: C.muted }}>{tc('cancel')}</span>
      </div>
      <p style={{ fontSize: 11, color: C.muted, margin: 0, lineHeight: 1.45 }}>{t('matchingCaption')}</p>
    </div>
  )
}

function AutoMock() {
  const t = useTranslations('demo')
  const money = useDemoMoney()
  const dates = t.raw('dates') as string[]
  const rows = [
    { date: dates[0], num: '2026/042', paid: true },
    { date: dates[1], num: '2026/032', paid: true },
    { date: dates[2], num: '2026/021', paid: true },
    { date: dates[3], num: '—', paid: false },
  ]
  return (
    <div style={{ background: C.bg, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: '0 12px 32px rgba(15,15,30,0.06)', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
        <div><div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{t('retainer')}</div><div style={{ fontSize: 12, color: C.muted }}>{t('retainerTerms', { amount: money(20000) })}</div></div>
        <span style={{ padding: '4px 10px', borderRadius: 999, background: C.greenSoft, color: C.green, fontSize: 11, fontWeight: 600 }}>{t('active')}</span>
      </div>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '110px 90px 1fr', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < 3 ? `1px dashed ${C.border}` : 'none', opacity: !row.paid ? 0.65 : 1 }}>
          <span style={{ fontSize: 12, color: C.muted }}>{row.date}</span>
          <span style={{ fontSize: 12, fontWeight: 600 }}>{row.num}</span>
          <span style={{ textAlign: 'right' }}>
            {row.paid
              ? <span style={{ display:'inline-block',padding:'2px 8px',borderRadius:999,background:C.greenSoft,color:C.green,fontSize:11,fontWeight:600 }}>{t('paid')}</span>
              : <span style={{ display:'inline-block',padding:'2px 8px',borderRadius:999,background:C.bgSoft,color:C.muted,fontSize:11,fontWeight:600,border:`1px dashed ${C.borderStrong}` }}>{t('scheduled')}</span>
            }
          </span>
        </div>
      ))}
    </div>
  )
}

function Highlights() {
  const t = useTranslations('home')
  const items = t.raw('highlights') as Item[]
  return (
    <section style={{ ...cont, padding: '0 32px 64px' }}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {items.map((it, i) => (
          <div key={it.title} style={{ background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 16, padding: 28 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.primaryDark, marginBottom: 14, letterSpacing: 1 }}>{String(i + 1).padStart(2, '0')}</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: C.fg, margin: '0 0 8px', letterSpacing: -0.3 }}>{it.title}</h3>
            <p style={{ fontSize: 14, color: C.fg2, margin: 0, lineHeight: 1.6 }}>{it.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function Features() {
  const t = useTranslations('home')
  return (
    <section id="funkce" style={{ ...cont, padding: '32px 32px 64px' }}>
      <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto 24px' }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('featuresKicker')}</div>
        <h2 style={{ ...disp, fontSize: 52, margin: 0, lineHeight: 1.05, letterSpacing: -2 }}>{t('featuresTitle')}</h2>
        <p style={{ fontSize: 17, color: C.muted, marginTop: 16, lineHeight: 1.55 }}>{t('featuresText')}</p>
      </div>
      <FeatureRow tag={t('rowSpeedTag')} title={t('rowSpeedTitle')} text={t('rowSpeedText')} reverse><InvoiceMock /></FeatureRow>
      <FeatureRow tag={t('rowBankTag')} title={t('rowBankTitle')} text={t('rowBankText')} extra={<BankDetails />}><BankMock /></FeatureRow>
      <FeatureRow tag={t('rowAutoTag')} title={t('rowAutoTitle')} text={t('rowAutoText')} reverse><AutoMock /></FeatureRow>
    </section>
  )
}

function FeatureGrid() {
  const t = useTranslations('home')
  return (
    <section style={{ ...cont, padding: '64px 32px 80px' }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {(t.raw('grid') as Item[]).map(f => (
          <div key={f.title} style={{ padding: 28, borderRadius: 14, border: `1px solid ${C.border}`, background: C.bg }}>
            <h3 style={{ fontSize: 17, fontWeight: 600, margin: 0, marginBottom: 8, letterSpacing: -0.3 }}>{f.title}</h3>
            <p style={{ fontSize: 14, color: C.muted, margin: 0, lineHeight: 1.55 }}>{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function FAQ() {
  const t = useTranslations('home')
  const locale = useLocale()
  const items = t.raw('faq') as { q: string; a: string }[]
  return (
    <section id="faq" style={{ ...cont, padding: '32px 32px 80px', maxWidth: 880 }}>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('faqKicker')}</div>
        <h2 style={{ ...disp, fontSize: 44, margin: 0, lineHeight: 1.05, letterSpacing: -1.5 }}>{t('faqTitle')}</h2>
      </div>
      {items.map(({ q, a }, i) => (
        <details key={i} style={{ borderTop: `1px solid ${C.border}`, borderBottom: i===items.length-1 ? `1px solid ${C.border}` : 'none', padding: '20px 0' }}>
          <summary style={{ fontSize: 17, fontWeight: 600, listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {q}<span style={{ fontSize: 20, color: C.muted, fontWeight: 400 }}>+</span>
          </summary>
          <div style={{ fontSize: 15, color: C.muted, marginTop: 12, lineHeight: 1.6, maxWidth: 700 }}>{a}</div>
        </details>
      ))}
      {locale === 'cs' && (
        <p style={{ fontSize: 15, color: C.muted, lineHeight: 1.7, margin: '24px 0 0' }}>
          Vyzkoušej <Link href="/generator" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>generátor faktur bez registrace</Link>,
          {' '}prohlédni si <Link href="/funkce" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>funkce online fakturace</Link>
          {' '}nebo <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>porovnej tarify Fakturo</Link>.
        </p>
      )}
    </section>
  )
}

function FeatureShowcaseSection() {
  const t = useTranslations('home')
  return (
    <section style={{ background: C.bgSoft, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, padding: '88px 0', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: '5%', left: '50%', transform: 'translateX(-50%)', width: 900, height: 500, background: 'radial-gradient(ellipse, rgba(10,10,10,0.08), transparent 70%)', filter: 'blur(50px)', pointerEvents: 'none' }} />
      <div style={{ ...cont, position: 'relative' }}>
        <div style={{ textAlign: 'center', maxWidth: 700, margin: '0 auto 56px' }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('showcaseKicker')}</div>
          <h2 style={{ ...disp, fontSize: 44, margin: 0, lineHeight: 1.05, letterSpacing: -1.5 }}>{t('showcaseTitle')}</h2>
          <p style={{ fontSize: 17, color: C.muted, marginTop: 16, lineHeight: 1.55 }}>{t('showcaseText')}</p>
        </div>
        <AppDemo />
      </div>
    </section>
  )
}

// Srovnání s Fakturoidem a iDokladem dává smysl jen na českém trhu — jinde se nezobrazuje.
function Comparison() {
  const t = useTranslations('compare')
  const rows = t.raw('rows') as { label: string; fakturo: string; fakturoid: string; idoklad: string }[]
  return (
    <section id="srovnani" style={{ ...cont, padding: '88px 32px' }}>
      <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 40px' }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('kicker')}</div>
        <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 16px', letterSpacing: -1.5 }}>{t('title')}</h2>
        <p style={{ fontSize: 16, color: C.muted, lineHeight: 1.65 }}>{t('text')}</p>
      </div>
      <div role="region" aria-labelledby="comparison-caption" tabIndex={0} className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm">
          <caption id="comparison-caption" className="px-4 py-4 text-left font-semibold">{t('caption')}</caption>
          <thead className="border-y border-slate-200 bg-slate-50">
            <tr>
              <th scope="col" className="px-4 py-3">Parametr</th>
              <th scope="col" className="px-4 py-3"><Link className="text-emerald-800 underline underline-offset-4" href="/cenik">Fakturo</Link></th>
              <th scope="col" className="px-4 py-3"><a className="underline underline-offset-4" href={FAKTUROID_PRICING.url}>Fakturoid</a></th>
              <th scope="col" className="px-4 py-3"><a className="underline underline-offset-4" href={IDOKLAD_PRICING.url}>iDoklad</a></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map(row => (
              <tr key={row.label}>
                <th scope="row" className="px-4 py-3 font-medium">{row.label}</th>
                <td className="px-4 py-3">{row.fakturo}</td>
                <td className="px-4 py-3">{row.fakturoid}</td>
                <td className="px-4 py-3">{row.idoklad}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ fontSize: 13, color: C.muted, margin: '14px 0 24px', textAlign: 'center' }}>
        {t('note')}
      </p>
      <div style={{ textAlign: 'center' }}>
        <Link href="/blog/faktura-online-zdarma-srovnani-2026" style={{ display: 'inline-block', padding: '13px 22px', borderRadius: 10, color: C.primaryDark, background: C.primarySoft, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>{t('details')}</Link>
      </div>
    </section>
  )
}

function UseCases() {
  const t = useTranslations('home')
  const nav = useTranslations('nav')
  return (
    <section style={{ ...cont, padding: '88px 32px' }}>
      <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 48px' }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('useCasesKicker')}</div>
        <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 16px', letterSpacing: -1.5 }}>{t('useCasesTitle')}</h2>
        <p style={{ fontSize: 16, color: C.muted, lineHeight: 1.65 }}>{t('useCasesText')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5" style={{ marginBottom: 20 }}>
        {(t.raw('useCases') as Item[]).map(g => (
          <div key={g.title} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 18, padding: 30 }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 10px', letterSpacing: -0.3 }}>{g.title}</h3>
            <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.65, margin: 0 }}>{g.text}</p>
          </div>
        ))}
      </div>
      <div style={{ background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 18, padding: '24px 30px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 4px', letterSpacing: -0.2 }}>{t('accountantTitle')}</h3>
          <p style={{ fontSize: 14, color: C.muted, margin: 0, lineHeight: 1.6, maxWidth: 480 }}>{t('accountantText')}</p>
        </div>
        <Link href="/funkce" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: C.primaryDark, fontSize: 14, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
          {nav('features')}
        </Link>
      </div>
    </section>
  )
}

function TrustBadge({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 999, maxWidth: '100%' }}>
      <span style={{ width: 28, height: 28, borderRadius: 999, background: C.primarySoft, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</span>
      {/* dlouhé texty (it, pl) se na mobilu musí zalomit, jinak stránka přeteče do strany */}
      <span style={{ fontSize: 13, fontWeight: 600, color: C.fg2, minWidth: 0 }}>{text}</span>
    </div>
  )
}

function TrustBlock() {
  const t = useTranslations('home')
  return (
    <section style={{ ...cont, padding: '0 32px 80px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', textAlign: 'center' }}>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: C.fg2, margin: '0 0 16px' }}>
          {t('trustA')}
        </p>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: C.fg2, margin: '0 0 32px' }}>
          {t('trustB')}
        </p>
        <p style={{ fontSize: 14, color: C.primaryDark, margin: '0 0 28px' }}>
          <Link href="/o-nas" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{t('trustDetails')}</Link>
          {' · '}<Link href="/kontakt" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{t('trustContact')}</Link>
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 28 }}>
          <TrustBadge text={t('trustEu')} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke={C.primaryDark} strokeWidth="1.8" /><path d="M12 3a9 9 0 0 1 0 18 9 9 0 0 1 0-18Z" stroke={C.primaryDark} strokeWidth="1.8" /><path d="M3 12h18" stroke={C.primaryDark} strokeWidth="1.8" /></svg>} />
          <TrustBadge text={t('trustEncrypted')} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="9" rx="2" stroke={C.primaryDark} strokeWidth="1.8" /><path d="M8 11V7a4 4 0 0 1 8 0v4" stroke={C.primaryDark} strokeWidth="1.8" /></svg>} />
          <TrustBadge text={t('trustGdpr')} icon={<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 3 4 6v6c0 4.5 3.4 7.7 8 9 4.6-1.3 8-4.5 8-9V6l-8-3Z" stroke={C.primaryDark} strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke={C.primaryDark} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>} />
        </div>
        <p style={{ fontSize: 14, color: C.muted, margin: 0 }}>
          {t.rich('trustImport', { strong: chunks => <strong style={{ color: C.fg2 }}>{chunks}</strong> })}
        </p>
      </div>
    </section>
  )
}

function CTA() {
  const t = useTranslations('home')
  return (
    <section style={{ padding: '0 32px 80px' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', background: C.bgDark, color: C.bg, borderRadius: 24, padding: '72px 48px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -200, left: '50%', transform: 'translateX(-50%)', width: 800, height: 600, background: `radial-gradient(ellipse, ${C.primary}33, transparent 70%)`, filter: 'blur(40px)' }} />
        <div style={{ position: 'relative' }}>
          <h2 style={{ ...disp, fontSize: 'clamp(2rem,4.5vw,3.5rem)', margin: 0, marginBottom: 16, lineHeight: 1.05, letterSpacing: -2, color: C.bg }}>{t('ctaTitle')}</h2>
          <p style={{ fontSize: 17, opacity: 0.7, marginBottom: 32, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.55 }}>{t('ctaText')}</p>
          <AuthLink style={ctaPrimaryStyle} signedOutLabel={t('ctaButton')} signedInLabel={t('toDashboard')} />
        </div>
      </div>
    </section>
  )
}

// Strukturovaná data pro vyhledávače — ceny a funkce z lib/pricing, texty v jazyce stránky.
function jsonLd(locale: Locale, t: (key: string) => string, faq: { q: string; a: string }[]) {
  const country = localeCountry(locale)
  const pageUrl = `${SITE_URL}${localizedPath(locale, '/')}`
  return [
    {
      '@context': 'https://schema.org',
      ...organizationJsonLd(),
    },
    // alternateName pomáhá Googlu s názvem webu ve výsledcích (jinak plete „Fakturo“ s podobnými značkami)
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Fakturo', alternateName: 'fakturo.online', url: `${SITE_URL}/`, inLanguage: country.formatLocale, publisher: { '@id': ORGANIZATION_ID } },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': SOFTWARE_ID,
      name: 'Fakturo',
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: t('ldSubCategory'),
      operatingSystem: 'Web browser',
      url: pageUrl,
      inLanguage: country.formatLocale,
      image: 'https://fakturo.online/opengraph-image.png',
      screenshot: 'https://fakturo.online/screenshots/dashboard.png',
      description: t('ldDescription'),
      ...(locale === 'cs' && { featureList: FEATURES.map(f => f.free ?? f.text) }),
      provider: { '@id': ORGANIZATION_ID },
      // Předplatné se platí v Kč bez ohledu na jazyk stránky.
      offers: planOffers(locale),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ]
}

export default async function HomePage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  const t = await getTranslations('home')
  const faq = t.raw('faq') as { q: string; a: string }[]
  return (
    <IntlScope namespaces={PUBLIC_NAMESPACES}>
    <div style={pageStyle}>
      <div style={meshBg} />
      {jsonLd(locale, key => t(key as 'ldDescription'), faq).map((ld, i) => (
        <JsonLd key={i} data={ld} />
      ))}
      <div style={{ position: 'relative', zIndex: 1 }}>
      <SiteNav />
      <main>
      <Hero />
      {locale === 'cs' && <ProMonthOffer />}
      <Reveal><FeatureShowcaseSection /></Reveal>
      <Reveal>
        <section style={{ ...cont, padding: '80px 32px', overflowX: 'clip' }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16" style={{ alignItems: 'end', marginBottom: 56 }}>
            <div>
              <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('howKicker')}</div>
              <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 4vw, 3.2rem)', margin: 0, maxWidth: 420 }}>
                {t('howTitle')}
              </h2>
            </div>
            <div>
              <p style={{ fontSize: 17, color: C.muted, margin: '0 0 16px', lineHeight: 1.6, maxWidth: 460 }}>
                {t('howText')}
              </p>
              <Link href="/generator" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 999, background: C.bgSoft, border: `1px solid ${C.border}`, fontSize: 13, fontWeight: 600, color: C.fg2, textDecoration: 'none' }}>
                {t('heroCta')}
              </Link>
            </div>
          </div>
          <PhoneDemo />
        </section>
      </Reveal>
      <Reveal><Highlights /></Reveal>
      <Reveal><Features /></Reveal>
      <Reveal><FeatureGrid /></Reveal>
      <Reveal><UseCases /></Reveal>
      {locale === 'cs' && <Reveal><Comparison /></Reveal>}
      <Reveal><TrustBlock /></Reveal>
      <Reveal>
        <section id="cenik" style={{ ...cont, padding: '80px 32px' }}>
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 56px' }}>
            <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('pricingKicker')}</div>
            <h2 style={{ ...disp, fontSize: 52, margin: 0, lineHeight: 1.05, letterSpacing: -2, marginBottom: 16 }}>{t('pricingTitle')}</h2>
            <p style={{ fontSize: 17, color: C.muted, margin: 0, lineHeight: 1.55 }}>{t('pricingText')}</p>
          </div>
          <PricingSection anchorId={null} />
        </section>
      </Reveal>
      <Reveal><FAQ /></Reveal>
      {locale === 'cs' && <HomeGuidesCs />}
      {locale === 'en' && <HomeGuidesEn />}
      <ProductLinks locale={locale} />
      <Reveal><CTA /></Reveal>
      </main>
      <PublicFooter />
      </div>
    </div>
    </IntlScope>
  )
}
