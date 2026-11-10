import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { PostBody } from '@/components/blog/PostBody'
import { JsonLd, breadcrumbs, faqPage, howTo } from '@/components/seo/JsonLd'
import { ProductLinks } from '@/components/seo/ProductLinks'
import { alternates, localizedPath, OG_IMAGE } from '@/i18n/seo'
import { LANDINGS, LANDING_LOCALES, type LandingLocale, type LandingSlug } from '@/lib/seo/landing-pages'
import { ORGANIZATION_ID, SITE_URL, SOFTWARE_ID, planOffers } from '@/lib/seo/product'
import { InvoiceShot } from '@/components/home/ProductShots'
import { FK, FK_LAYOUT, FK_RADIUS, FK_TYPE } from '@/lib/design/tokens'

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

// Barvy a typografie z jednotné sady vzhledu (src/lib/design/tokens.ts), stejně jako na homepage.
const C = { bg: FK.surface, soft: FK.sunken, fg: FK.ink, body: FK.body, muted: FK.muted, border: FK.line, borderStrong: FK.lineStrong, primary: FK.accent, primaryDark: FK.accentStrong }
// Barvy, najetí a stisk řeší třídy .fk-btn-primary / .fk-btn-secondary v globals.css.
const button = { padding: '14px 20px', borderRadius: FK_RADIUS.control, fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } as const
const cont = { maxWidth: FK_LAYOUT.maxWidth, margin: '0 auto', paddingLeft: FK_LAYOUT.gutter, paddingRight: FK_LAYOUT.gutter } as const

export function ProductLanding({ slug, locale }: { slug: LandingSlug; locale: string }) {
  if (!isLandingLocale(locale)) notFound()
  setRequestLocale(locale)
  const content = LANDINGS[slug][locale]
  const cs = locale === 'cs'
  const path = (p: string) => localizedPath(locale, p)
  const accountFirst = slug === 'faktury-online'
  const pagePath = path(`/${slug}`)
  const stripMdLinks = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  const howToSteps = content.blocks
    .filter((b): b is { t: 'ol'; items: string[] } => b.t === 'ol')
    .flatMap(b => b.items)
    .map((item, i) => ({
      name: cs ? `Krok ${i + 1}` : `Step ${i + 1}`,
      text: stripMdLinks(item),
    }))

  return (
    <>
      <JsonLd data={breadcrumbs([{ name: content.heading, path: pagePath }], path('/'))} />
      <JsonLd data={faqPage(content.faq)} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': SOFTWARE_ID,
        name: 'Fakturo',
        url: `${SITE_URL}${pagePath}`,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        inLanguage: locale,
        description: content.description,
        offers: planOffers(locale as 'cs' | 'en'),
        provider: { '@id': ORGANIZATION_ID },
      }} />
      {howToSteps.length > 0 && (
        <JsonLd data={howTo(content.heading, content.description, howToSteps)} />
      )}

      {/* Úvod: jedna věta, co stránka nabízí, hlavní tlačítko a hned vedle skutečná faktura. Vše zarovnané vlevo. */}
      <section style={{ ...cont, paddingTop: 'clamp(32px, 7vw, 80px)', paddingBottom: 'clamp(32px, 6vw, 64px)' }}>
        <nav aria-label={cs ? 'Drobečková navigace' : 'Breadcrumbs'} style={{ fontSize: 14, color: C.muted, marginBottom: 24 }}>
          <Link href={path('/')} style={{ color: C.muted }}>Fakturo</Link>
          <span aria-hidden style={{ margin: '0 8px' }}>/</span>
          <span>{content.heading}</span>
        </nav>
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-10 lg:gap-20" style={{ alignItems: 'center' }}>
          <div>
            <h1 className="fk-settle" style={{ ...FK_TYPE.display, fontSize: 'clamp(2.3rem, 5.2vw, 3.75rem)', maxWidth: '14ch', margin: '0 0 20px', textWrap: 'balance' }}>{content.heading}</h1>
            <p className="fk-rise fk-rise-2" style={{ fontSize: 'clamp(1.0625rem, 1.5vw, 1.1875rem)', lineHeight: 1.55, color: C.body, maxWidth: '30em', margin: '0 0 32px' }}>{content.intro}</p>
            <div className="flex flex-col min-[420px]:flex-row flex-wrap fk-rise fk-rise-3" style={{ gap: 10 }}>
              <Link href={path(accountFirst ? '/sign-up' : '/generator')} className="fk-btn fk-btn-primary" style={button}>
                {accountFirst ? (cs ? 'Založit účet zdarma' : 'Create a free account') : (cs ? 'Vystavit fakturu bez registrace' : 'Create an invoice without signing up')}
              </Link>
              <Link href={path(accountFirst ? '/generator' : '/sign-up')} className="fk-btn fk-btn-secondary" style={button}>
                {accountFirst ? (cs ? 'Jedna faktura bez registrace' : 'One invoice without signing up') : (cs ? 'Účet pro další faktury zdarma' : 'Free account for repeat invoices')}
              </Link>
            </div>
          </div>
          <InvoiceShot priority className="fk-settle" sizes="(min-width: 768px) 420px, 100vw"
            alt={cs ? 'Faktura č. 2026042 vytvořená ve Fakturu jako PDF: dodavatel Jana Nováková, odběratel Studio Pixel s.r.o., tři položky, QR platba a částka k úhradě 24 850 Kč. Údaje jsou vymyšlené.' : 'Invoice no. 2026042 created in Fakturo as a PDF: supplier Jana Nováková, client Studio Pixel s.r.o., three items, a payment QR code and the amount due. The details are made up.'}
            caption={cs ? 'Skutečné PDF z generátoru Fakturo. Údaje i účet jsou vymyšlené.' : 'A real PDF from the Fakturo generator. All details and the account are made up.'} />
        </div>
      </section>

      <div style={{ ...cont, paddingBottom: 56 }}>
        <div style={{ borderTop: `1px solid ${C.fg}`, paddingTop: 8 }}>
          <div style={{ maxWidth: 720 }}>
            <PostBody blocks={[...content.blocks, { t: 'faq', items: content.faq.map(([q, a]) => ({ q, a })) }]} faqTitle={cs ? 'Časté otázky' : 'Frequently asked questions'} plainLists />
            <p style={{ fontSize: 16, lineHeight: 1.75, color: C.body, marginTop: 32 }}>
              {cs ? 'Prohlédni si ' : 'Explore the '}
              <Link href={path('/funkce')} style={{ color: C.primaryDark }}>{cs ? 'všechny funkce' : 'features'}</Link>
              {cs ? ', porovnej ' : ', compare '}
              <Link href={path('/cenik')} style={{ color: C.primaryDark }}>{cs ? 'plány v ceníku' : 'pricing plans'}</Link>
              {cs ? ' nebo se začti do ' : ' or read our '}
              <Link href="/blog" style={{ color: C.primaryDark }}>{cs ? 'návodů na blogu' : 'Czech invoicing guides'}</Link>.
            </p>
          </div>
        </div>
      </div>

      <section style={{ ...cont, paddingBottom: 64 }}>
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-5 md:gap-16" style={{ borderTop: `1px solid ${C.fg}`, paddingTop: 28, alignItems: 'end' }}>
          <div>
            <h2 style={{ ...FK_TYPE.h2, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', margin: '0 0 12px' }}>{cs ? 'Další fakturu už bez přepisování' : 'Make the next invoice easier'}</h2>
            <p style={{ color: C.body, fontSize: 16, lineHeight: 1.6, margin: 0, maxWidth: FK_LAYOUT.measure }}>{cs ? 'Ulož si klienty. Měj faktury i platby na jednom místě. Free plán je zdarma pro až 5 klientů.' : 'Save your clients. Keep invoices and payments together. The Free plan supports up to 5 clients.'}</p>
          </div>
          <div className="md:justify-self-end">
            <Link href={path('/sign-up')} className="fk-btn fk-btn-primary" style={button}>{cs ? 'Vyzkoušej zdarma' : 'Try it free'}</Link>
          </div>
        </div>
      </section>
      <ProductLinks locale={locale} exclude={slug} />
    </>
  )
}
