import type { Metadata } from 'next'
import { useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { alternates, localizedPath, OG_IMAGE } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { PRICES } from '@/lib/pricing'
import { softwareApplicationJsonLd } from '@/lib/seo/product'
import { PricingSection } from '@/components/PricingSection'
import { JsonLd, breadcrumbs, faqPage } from '@/components/seo/JsonLd'
import { AppScreenshot } from '@/components/seo/AppScreenshot'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'pricingPage' })
  return {
    alternates: alternates(locale, '/cenik'),
    title: t('metaTitle'),
    description: t('metaDescription'),
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      url: localizedPath(locale, '/cenik'),
      type: 'website',
      siteName: 'Fakturo',
      images: [OG_IMAGE],
    },
  }
}

const C = {
  bg: '#ffffff', bgSoft: '#fafafa',
  fg: '#0c0c0e', fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef', borderStrong: '#d4d4d8',
  primary: '#15803d', primaryDark: '#166534', primarySoft: '#dcfce7',
  green: '#16a34a', greenSoft: '#dcfce7',
}
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }
const disp = { letterSpacing: -2, fontWeight: 600 }

export default async function CenikPage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  return <CenikContent locale={locale} />
}

function CenikContent({ locale }: { locale: Locale }) {
  const t = useTranslations('pricingPage')
  const faqItems = (t.raw('faq') as { q: string; a: string }[]).map(({ q, a }) => [q, a] as [string, string])
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={softwareApplicationJsonLd({ locale })} />
      <JsonLd data={faqPage(faqItems)} />
      <JsonLd data={breadcrumbs([{ name: t('kicker'), path: localizedPath(locale, '/cenik') }])} />
      {/* Hero */}
      <section style={{ ...cont, padding: '96px 32px 72px', textAlign: 'center' }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{t('kicker')}</div>
        <h1 style={{ ...disp, fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 auto 16px', maxWidth: 760 }}>
          {t('titleA')}
        </h1>
        <p style={{ ...disp, fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', lineHeight: 1.15, letterSpacing: -1.5, margin: '0 auto 20px', maxWidth: 760, color: C.fg2, fontWeight: 600 }}>
          {t('titleB')}
        </p>
        <p style={{ fontSize: 18, color: C.muted, margin: '0 auto', maxWidth: 720, lineHeight: 1.6 }}>
          {locale === 'cs'
            ? `Plán Zdarma je za ${PRICES.free.monthly} Kč: neomezené faktury až pro 5 klientů, PDF, QR platba a párování plateb z výpisu, bez karty. Start stojí ${PRICES.start.monthly} Kč měsíčně, při roční platbě ${PRICES.start.annual} Kč měsíčně, a přidá neomezené klienty a exporty. Pro stojí ${PRICES.pro.monthly} Kč měsíčně, při roční platbě ${PRICES.pro.annual} Kč měsíčně, a přidá upomínky a pravidelné faktury. Zrušíš kdykoliv.`
            : t('text')}
        </p>
      </section>

      <PricingSection />

      {/* Roční ceny v úvodu české stránky už jsou z pricing.ts. Anglický úvod je kratší, proto je tu statický odstavec. */}
      {locale !== 'cs' && (
      <div style={{ ...cont, maxWidth: 880, padding: '32px 32px 0' }}>
        <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: 0 }}>
          {`With annual billing Start costs ${PRICES.start.annual} CZK per month (${PRICES.start.monthly} CZK monthly) and Pro costs ${PRICES.pro.annual} CZK per month (${PRICES.pro.monthly} CZK monthly). The Free plan is 0 CZK.`}
        </p>
      </div>
      )}

      {/* Skutečné snímky z nastavení appky, smyšlená data. Návrh popisků – nutná lidská kontrola. */}
      {locale === 'cs' && (
        <section style={{ ...cont, maxWidth: 880, padding: '48px 32px 0' }}>
          <h2 style={{ ...disp, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', letterSpacing: -1, margin: '0 0 12px' }}>Jak tarify vypadají v aplikaci</h2>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 24px' }}>
            V plánu Zdarma vidíš v nastavení všechny funkce. Ty z vyšších tarifů jsou zamčené a u každé je napsané, ve kterém plánu ji najdeš.
          </p>
          <AppScreenshot
            src="/screenshots/cenik/free-plan-funkce-podle-tarifu.webp" width={1600} height={1263} maxWidth={816}
            alt="Nastavení účtu v plánu Zdarma: automatické upomínky zamčené pro plán Pro, párování plateb z bankovního výpisu dostupné zdarma a export pro účetní programy zamčený pro plán Start"
            caption="Plán Zdarma: párování plateb z výpisu funguje, upomínky odemkne Pro a export pro účetní Start."
          />
          <AppScreenshot
            src="/screenshots/cenik/pro-automaticke-upominky.webp" width={1600} height={1263} maxWidth={816}
            alt="Nastavení automatických upomínek v plánu Pro: tón upomínek, náhled textu první upomínky a výběr termínů před splatností a po ní"
            caption="Plán Pro: automatické upomínky s volbou tónu a termínů."
          />
        </section>
      )}

      {locale === 'cs' && (
        <div style={{ ...cont, maxWidth: 880, padding: '32px 32px 0' }}>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: 0 }}>
            Potřebuješ jen jednu fakturu? <Link href="/faktura-online-zdarma" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>Faktura online zdarma bez registrace</Link> funguje v generátoru bez účtu.
            {' '}Srovnání tarifu zdarma s Fakturoidem je v článku <Link href="/blog/fakturacni-program-pro-osvc" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>Fakturoid zdarma</Link>.
            {' '}Pro pravidelné používání si vyber účet výše. Co umí navíc, najdeš v <Link href="/funkce" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>přehledu funkcí</Link>.
          </p>
        </div>
      )}

      {/* FAQ */}
      <section style={{ ...cont, padding: '96px 32px', maxWidth: 880 }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('faqKicker')}</div>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3vw, 2.6rem)', margin: 0 }}>{t('faqTitle')}</h2>
        </div>
        {faqItems.map(([q, a], i) => (
          <details key={i} style={{ borderTop: `1px solid ${C.border}`, borderBottom: i === faqItems.length - 1 ? `1px solid ${C.border}` : 'none', padding: '20px 0' }}>
            <summary style={{ fontSize: 17, fontWeight: 600, listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {q}<span style={{ fontSize: 20, color: C.muted, fontWeight: 400 }}>+</span>
            </summary>
            <div style={{ fontSize: 15, color: C.muted, marginTop: 12, lineHeight: 1.6 }}>{a}</div>
          </details>
        ))}
      </section>

      {/* Bottom CTA */}
      <section style={{ padding: '0 32px 96px' }}>
        <div style={{ ...cont, background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 20, padding: '64px 48px', textAlign: 'center' }}>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 16px' }}>{t('ctaTitle')}</h2>
          <p style={{ fontSize: 16, color: C.muted, margin: '0 0 32px', lineHeight: 1.6 }}>
            {t('ctaText')}
          </p>
          <Link href="/sign-up" className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{
            background: C.primary, color: C.bg, padding: '13px 26px', borderRadius: 10,
            fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-block',
          }}>
            {t('cta')}
          </Link>
        </div>
      </section>
    </div>
  )
}
