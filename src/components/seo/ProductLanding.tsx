import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { PostBody } from '@/components/blog/PostBody'
import { JsonLd, breadcrumbs, faqPage, howTo } from '@/components/seo/JsonLd'
import { ProductLinks } from '@/components/seo/ProductLinks'
import { GeneratorOnLanding } from '@/components/generator/GeneratorOnLanding'
import { GENERATOR_GUIDE_FAQ as GUIDE_FAQ_CS } from '@/components/generator/GeneratorGuideCs'
import { GENERATOR_GUIDE_FAQ as GUIDE_FAQ_EN } from '@/components/generator/GeneratorGuideEn'
import { alternates, localizedPath, OG_IMAGE } from '@/i18n/seo'
import { LANDINGS, LANDING_LOCALES, type LandingLocale, type LandingSlug } from '@/lib/seo/landing-pages'
import { ORGANIZATION_ID, SITE_URL, softwareApplicationJsonLd } from '@/lib/seo/product'

function isLandingLocale(locale: string): locale is LandingLocale {
  return LANDING_LOCALES.some(l => l === locale)
}

export function landingStaticParams() {
  return LANDING_LOCALES.map(locale => ({ locale }))
}

export function landingMetadata(slug: LandingSlug, locale: string): Metadata {
  if (!isLandingLocale(locale)) return {}
  const content = LANDINGS[slug][locale]
  return {
    title: content.title,
    description: content.description,
    robots: { index: true, follow: true },
    alternates: alternates(locale, `/${slug}`, LANDING_LOCALES),
    openGraph: {
      title: content.title, description: content.description,
      url: localizedPath(locale, `/${slug}`), type: 'website', siteName: 'Fakturo',
      locale: locale === 'cs' ? 'cs_CZ' : 'en_US', images: [OG_IMAGE],
    },
  }
}

const C = { bg: '#ffffff', soft: '#fafafa', fg: '#0c0c0e', muted: '#6b7280', border: '#ececef', primary: '#15803d' }
const button = { padding: '13px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-block' } as const

function mergeFaq(primary: [string, string][], extra: [string, string][]): [string, string][] {
  const norm = (q: string) => q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const seen = new Set(primary.map(([q]) => norm(q)))
  return [...primary, ...extra.filter(([q]) => !seen.has(norm(q)))]
}

export function ProductLanding({ slug, locale }: { slug: LandingSlug; locale: string }) {
  if (!isLandingLocale(locale)) notFound()
  setRequestLocale(locale)
  const content = LANDINGS[slug][locale]
  const cs = locale === 'cs'
  const path = (p: string) => localizedPath(locale, p)
  const hasForm = slug === 'faktura-online-zdarma'
  const pagePath = path(`/${slug}`)
  // Stránka s generátorem má jediný FAQ blok: otázky stránky + otázky pod generátorem, bez duplicit.
  const faqItems: [string, string][] = hasForm ? mergeFaq(locale === 'cs' ? GUIDE_FAQ_CS : GUIDE_FAQ_EN, content.faq) : content.faq
  const stripMd = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1')
  // Snímky z appky s vyplněným `step` se v HowTo přiřadí ke stejnému kroku.
  const stepImages = (n: number) => content.blocks.flatMap(b => (b.t === 'figure' && b.step === n ? [b.src] : []))
  const howToSteps = content.blocks
    .filter((b): b is { t: 'ol'; items: string[] } => b.t === 'ol')
    .flatMap(b => b.items)
    .map((item, i) => {
      const named = item.match(/^\*\*([^*]+)\*\*/)
      return {
        name: named ? named[1] : (cs ? `Krok ${i + 1}` : `Step ${i + 1}`),
        text: stripMd(item),
        image: stepImages(i + 1),
      }
    })

  return (
    <>
      <JsonLd data={breadcrumbs([{ name: content.heading, path: pagePath }], path('/'))} />
      {faqItems.length > 0 && <JsonLd data={faqPage(faqItems)} />}
      <JsonLd data={softwareApplicationJsonLd({
        locale: locale as 'cs' | 'en',
        description: content.description,
      })} />
      {hasForm && (
        <JsonLd data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: cs ? 'Generátor faktur Fakturo' : 'Fakturo invoice generator',
          url: `${SITE_URL}${pagePath}`,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web',
          inLanguage: locale,
          isAccessibleForFree: true,
          description: content.description,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'CZK' },
          provider: { '@id': ORGANIZATION_ID },
        }} />
      )}
      {howToSteps.length > 0 && (
        <JsonLd data={howTo(content.heading, content.description, howToSteps)} />
      )}

      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '96px 32px 64px', textAlign: 'center' }}>
        <nav aria-label={cs ? 'Drobečková navigace' : 'Breadcrumbs'} style={{ fontSize: 14, color: C.muted, marginBottom: 28 }}>
          <Link href={path('/')} style={{ color: C.muted }}>Fakturo</Link>
          <span aria-hidden style={{ margin: '0 8px' }}>/</span>
          <span>{content.heading}</span>
        </nav>
        <h1 style={{ fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', fontWeight: 600, lineHeight: 1.02, letterSpacing: -3, maxWidth: 860, margin: '0 auto 24px' }}>{content.heading}</h1>
        <p style={{ fontSize: 19, lineHeight: 1.55, color: C.muted, maxWidth: 640, margin: '0 auto 32px' }}>{content.intro}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
          {hasForm ? (
            <a href="#generator" className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{ ...button, background: C.primary, color: C.bg }}>
              {cs ? 'Vyplnit fakturu bez registrace' : 'Fill in an invoice without signing up'}
            </a>
          ) : (
            <Link href={path('/faktura-online-zdarma')} className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{ ...button, background: C.primary, color: C.bg }}>
              {cs ? 'Vystavit fakturu bez registrace' : 'Create an invoice without signing up'}
            </Link>
          )}
          <Link href={path('/sign-up')} className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{ ...button, color: C.fg, border: `1px solid ${C.border}` }}>
            {cs ? 'Účet pro další faktury zdarma' : 'Free account for repeat invoices'}
          </Link>
        </div>
      </section>
      {hasForm && <GeneratorOnLanding locale={locale} faq={faqItems} />}

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 24px 64px' }}>
        <PostBody blocks={hasForm ? content.blocks : [...content.blocks, { t: 'faq', items: faqItems.map(([q, a]) => ({ q, a })) }]} faqTitle={cs ? 'Časté otázky' : 'Frequently asked questions'} />
        <p style={{ fontSize: 16, lineHeight: 1.75, color: C.muted, marginTop: 32 }}>
          {cs ? 'Prohlédni si ' : 'Explore the '}
          <Link href={path('/funkce')} style={{ color: C.primary }}>{cs ? 'všechny funkce' : 'features'}</Link>
          {cs ? ', porovnej ' : ', compare '}
          <Link href={path('/cenik')} style={{ color: C.primary }}>{cs ? 'plány v ceníku' : 'pricing plans'}</Link>
          {cs ? ' nebo se začti do ' : ' or read our '}
          <Link href="/blog" style={{ color: C.primary }}>{cs ? 'návodů na blogu' : 'Czech invoicing guides'}</Link>.
        </p>
      </div>

      <section style={{ maxWidth: 760, margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{ padding: 32, borderRadius: 18, background: C.soft, border: `1px solid ${C.border}` }}>
          <h2 style={{ fontSize: 26, fontWeight: 600, letterSpacing: -1, margin: '0 0 12px' }}>{cs ? 'Další fakturu už bez přepisování' : 'Make the next invoice easier'}</h2>
          <p style={{ color: C.muted, fontSize: 16, lineHeight: 1.6, margin: '0 0 22px' }}>{cs ? 'Ulož si klienty. Měj faktury i platby na jednom místě. Free plán je zdarma pro až 5 klientů.' : 'Save your clients. Keep invoices and payments together. The Free plan supports up to 5 clients.'}</p>
          <Link href={path('/sign-up')} style={{ ...button, background: C.primary, color: C.bg }}>{cs ? 'Vyzkoušej zdarma' : 'Try it free'}</Link>
        </div>
      </section>
      <ProductLinks locale={locale} exclude={slug} />
    </>
  )
}
