import React from 'react'
import type { Metadata } from 'next'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { OG_IMAGE, alternates, localeCountry, localizedPath } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { PricingSection } from '@/components/PricingSection'
import { AuthLink, HeroAuthLinks } from '@/components/home/HomeAuthLinks'
import { SiteNav } from '@/components/layout/SiteNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { JsonLd } from '@/components/seo/JsonLd'
import { ProMonthOffer } from '@/components/home/ProMonthOffer'
import { Reveal } from '@/components/Reveal'
import { IntlScope } from '@/components/i18n/IntlScope'
import { PUBLIC_NAMESPACES } from '@/i18n/scopes'
import { FEATURES } from '@/lib/pricing'
import { ORGANIZATION_ID, SITE_URL, organizationJsonLd, softwareApplicationJsonLd } from '@/lib/seo/product'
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
const disp = { letterSpacing: '-0.04em', fontWeight: 600 }
const padX = 'clamp(20px, 5vw, 32px)'
const cont: React.CSSProperties = { maxWidth: 1180, margin: '0 auto', padding: `0 ${padX}` }
// Plynulá velikost: na mobilu se nadpis vejde s textem sekce, na desktopu zůstane velký.
const displayH2: React.CSSProperties = { ...disp, fontSize: 'clamp(1.85rem, 4.2vw, 3.25rem)', lineHeight: 1.08, margin: 0 }
const displayH3: React.CSSProperties = { ...disp, fontSize: 'clamp(1.45rem, 3.2vw, 2.5rem)', lineHeight: 1.12, margin: 0, marginBottom: 16, letterSpacing: '-0.03em' }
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
    <section style={{ padding: 'clamp(48px, 9vw, 88px) 0 clamp(40px, 6vw, 64px)', position: 'relative', overflow: 'hidden' }}>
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

function FAQ() {
  const t = useTranslations('home')
  const locale = useLocale()
  const items = t.raw('faq') as { q: string; a: string }[]
  return (
    <section id="faq" style={{ ...cont, padding: `clamp(24px, 4vw, 32px) ${padX} clamp(48px, 8vw, 80px)`, maxWidth: 880 }}>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('faqKicker')}</div>
        <h2 style={displayH2}>{t('faqTitle')}</h2>
      </div>
      <div className="fk-faq">
      {items.map(({ q, a }) => (
        <details key={q}>
          <summary>
            {q}
            <span className="fk-faq-icon" aria-hidden="true"><i /><i /></span>
          </summary>
          <div className="fk-faq-body">{a}</div>
        </details>
      ))}
      </div>
      {locale === 'cs' && (
        <p style={{ fontSize: 15, color: C.muted, lineHeight: 1.7, margin: '24px 0 0' }}>
          Vyzkoušej <Link href="/faktura-online-zdarma" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>generátor faktur bez registrace</Link>,
          {' '}prohlédni si <Link href="/funkce" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>funkce online fakturace</Link>
          {' '}nebo <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>porovnej tarify Fakturo</Link>.
        </p>
      )}
    </section>
  )
}

function CTA() {
  const t = useTranslations('home')
  return (
    <section style={{ padding: `0 ${padX} clamp(48px, 8vw, 80px)` }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', background: C.bgDark, color: C.bg, borderRadius: 'clamp(16px, 4vw, 24px)', padding: 'clamp(44px, 8vw, 72px) clamp(22px, 5vw, 48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -200, left: '50%', transform: 'translateX(-50%)', width: 800, height: 600, background: `radial-gradient(ellipse, ${C.primary}33, transparent 70%)`, filter: 'blur(40px)' }} />
        <div style={{ position: 'relative' }}>
          <h2 style={{ ...displayH2, marginBottom: 16, color: C.bg }}>{t('ctaTitle')}</h2>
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
  return [
    {
      '@context': 'https://schema.org',
      ...organizationJsonLd(),
    },
    // alternateName pomáhá Googlu s názvem webu ve výsledcích (jinak plete „Fakturo“ s podobnými značkami)
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Fakturo', alternateName: 'fakturo.online', url: `${SITE_URL}/`, inLanguage: country.formatLocale, publisher: { '@id': ORGANIZATION_ID } },
    softwareApplicationJsonLd({
      locale,
      applicationSubCategory: t('ldSubCategory'),
      operatingSystem: 'Web browser',
      inLanguage: country.formatLocale,
      image: 'https://fakturo.online/opengraph-image.png',
      screenshot: 'https://fakturo.online/screenshots/dashboard.png',
      description: t('ldDescription'),
      ...(locale === 'cs' ? { featureList: FEATURES.map(f => f.free ?? f.text) } : {}),
    }),
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ]
}


// Skutečný snímek z běžící aplikace (demo účet s vymyšlenými údaji). Na mobilu se bere
// samostatný snímek mobilní verze, ne zmenšený desktop.
function Shot({ name, alt, priority, w = 1800, h = 1125 }: { name: string; alt: string; priority?: boolean; w?: number; h?: number }) {
  return (
    <div className="fk-shot" style={{ borderRadius: 16, overflow: 'hidden', border: `1px solid ${C.borderStrong}`, background: C.bg, boxShadow: '0 24px 60px -24px rgba(15,15,30,0.28), 0 2px 6px rgba(15,15,30,0.06)' }}>
      <picture>
        <source media="(max-width: 767px)" srcSet={`/landing/app/${name}-mobile.webp`} width={780} height={1440} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/landing/app/${name}-desktop.webp`} width={w} height={h} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : undefined} style={{ display: 'block', width: '100%', height: 'auto' }} />
      </picture>
    </div>
  )
}

function FeatureRow({ name, title, text, note, reverse, w, h }: { name: string; title: string; text: string; note?: string; reverse?: boolean; w?: number; h?: number }) {
  return (
    <Reveal>
      <div className="grid grid-cols-1 md:grid-cols-[4fr_7fr] gap-8 md:gap-14" style={{ alignItems: 'center', padding: 'clamp(28px, 5vw, 56px) 0' }}>
        <div className={reverse ? 'md:order-2' : undefined}>
          <h2 style={{ ...displayH3, marginBottom: 12 }}>{title}</h2>
          <p style={{ fontSize: 17, lineHeight: 1.55, color: C.muted, margin: 0 }}>{text}</p>
          {note && <p style={{ fontSize: 14, lineHeight: 1.55, color: C.muted, margin: '14px 0 0' }}>{note}</p>}
        </div>
        <div className={reverse ? 'md:order-1' : undefined}><Shot name={name} alt={title} w={w} h={h} /></div>
      </div>
    </Reveal>
  )
}

function Showcase() {
  const t = useTranslations('home')
  const hl = t.raw('highlights') as { title: string; text: string }[]
  return (
    <section style={{ ...cont, padding: `clamp(8px, 2vw, 16px) ${padX} clamp(24px, 4vw, 40px)` }}>
      <FeatureRow name="invoices" title={t('shotInvoices.title')} text={t('shotInvoices.text')} />
      <FeatureRow name="editor" title={hl[0].title} text={hl[0].text} reverse w={1800} h={1250} />
      <FeatureRow name="matching" title={hl[1].title} text={hl[1].text} note={t('rowBankNote')} w={1800} h={1250} />
      <FeatureRow name="clients" title={t('shotClients.title')} text={t('shotClients.text')} reverse />
      <p style={{ fontSize: 13, color: C.muted, textAlign: 'center', margin: '8px 0 0' }}>{t('shotNote')}</p>
    </section>
  )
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
      <section style={{ ...cont, padding: `0 ${padX} clamp(16px, 3vw, 24px)` }}>
        <Reveal><Shot name="dashboard" alt={t('shotDashboard.title')} priority /></Reveal>
        <div style={{ textAlign: 'center', maxWidth: 560, margin: '28px auto 0' }}>
          <h2 style={{ ...displayH3, marginBottom: 10 }}>{t('shotDashboard.title')}</h2>
          <p style={{ fontSize: 17, lineHeight: 1.55, color: C.muted, margin: 0 }}>{t('shotDashboard.text')}</p>
        </div>
      </section>
      <Showcase />
      <Reveal>
        <section id="cenik" style={{ ...cont, padding: `clamp(40px, 7vw, 72px) ${padX}` }}>
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 40px' }}>
            <h2 style={{ ...displayH2, marginBottom: 12 }}>{t('pricingTitle')}</h2>
            <p style={{ fontSize: 17, color: C.muted, margin: 0, lineHeight: 1.55 }}>{t('pricingText')}</p>
          </div>
          <PricingSection anchorId={null} />
        </section>
      </Reveal>
      <Reveal><FAQ /></Reveal>
      <Reveal><CTA /></Reveal>
      <p style={{ ...cont, fontSize: 13, color: C.muted, textAlign: 'center', margin: '0 auto', paddingBottom: 32 }}>{t('trustA')}</p>
      </main>
      <PublicFooter cta={false} />
      </div>
    </div>
    </IntlScope>
  )
}
