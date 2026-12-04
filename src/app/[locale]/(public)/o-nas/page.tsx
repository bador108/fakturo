import type { Metadata } from 'next'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Zap, Scissors, Globe2, Lock } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { alternates, localizedPath, OG_IMAGE } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { JsonLd, aboutPage, breadcrumbs } from '@/components/seo/JsonLd'
import { SITE_URL } from '@/lib/seo/product'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'aboutPage' })
  return {
    alternates: alternates(locale, '/o-nas'),
    title: t('metaTitle'),
    description: t('metaDescription'),
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      url: localizedPath(locale, '/o-nas'),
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
  border: '#ececef',
  primary: '#15803d', primarySoft: '#dcfce7',
  green: '#16a34a', greenSoft: '#dcfce7',
}
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }
const disp = { letterSpacing: -2, fontWeight: 600 }

const ICONS = [Zap, Scissors, Globe2, Lock]

export default async function ONasPage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  return <Content />
}

function Content() {
  const t = useTranslations('aboutPage')
  const locale = useLocale() as Locale
  const principles = t.raw('principles') as { title: string; text: string }[]
  const trust = t.raw('trustItems') as { title: string; text: string }[]
  const pagePath = localizedPath(locale, '/o-nas')
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={aboutPage(t('title'), t('metaDescription'), `${SITE_URL}${pagePath}`)} />
      <JsonLd data={breadcrumbs([{ name: t('kicker'), path: pagePath }])} />
      {/* Hero */}
      <section style={{ ...cont, padding: '96px 32px 80px' }}>
        <div style={{ maxWidth: 760 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{t('kicker')}</div>
          <h1 style={{ ...disp, fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 0 28px' }}>
            {t('title')}
          </h1>
          <p style={{ fontSize: 19, lineHeight: 1.65, color: C.muted, margin: '0 0 20px', maxWidth: 620 }}>
            {t('textA')}
          </p>
          <p style={{ fontSize: 17, lineHeight: 1.65, color: C.muted, margin: 0, maxWidth: 620 }}>
            {t('textB')}
          </p>
        </div>
      </section>

      {/* Principles */}
      <section style={{ ...cont, padding: '96px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('valuesKicker')}</div>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 3rem)', margin: 0, letterSpacing: -1.5 }}>{t('valuesTitle')}</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24 }}>
          {principles.map((p, i) => {
            const Icon = ICONS[i % ICONS.length]
            return (
              <div key={p.title} style={{ padding: 32, borderRadius: 16, border: `1px solid ${C.border}`, background: C.bg }}>
                <div style={{ marginBottom: 16 }}><Icon size={24} color={C.fg} /></div>
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 12px', letterSpacing: -0.3 }}>{p.title}</h3>
                <p style={{ fontSize: 15, color: C.muted, margin: 0, lineHeight: 1.65 }}>{p.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Doplněk jen pro češtinu: proč Fakturo vzniklo, jak vznikají návody a co produkt neumí. Bez údajů o provozovateli. */}
      {locale === 'cs' && (
        <section style={{ ...cont, maxWidth: 880, padding: '0 32px 96px' }}>
          <h2 style={{ ...disp, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', letterSpacing: -1, margin: '0 0 12px' }}>Proč Fakturo vzniklo</h2>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 40px' }}>
            Fakturační nástroje bývají příliš složité, drahé nebo nepřehledné, a to bylo důvodem, proč Fakturo vzniklo. V praxi to znamená, že jednu fakturu stáhneš jako PDF bez účtu, tarif Zdarma nemá časový limit a svoje data si můžeš kdykoli exportovat. Jak to vypadá v aplikaci, ukazuje přehled <Link href="/funkce" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>funkcí</Link>, ceny jsou v <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>ceníku</Link>.
          </p>

          <h2 style={{ ...disp, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', letterSpacing: -1, margin: '0 0 12px' }}>Jak píšeme návody</h2>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 40px' }}>
            U článků na blogu je jako autor uveden provozovatel webu. U právních a daňových témat odkazujeme na znění předpisů a oficiální stránky a u zdroje uvádíme datum, kdy jsme údaje porovnali. Datum aktualizace měníme jen tehdy, když se v článku změní věcný údaj. Návody jsou obecný přehled, ne daňová ani právní rada, a kontrolu účetním nebo daňovým poradcem zatím neuvádíme. Celý postup je na stránce <Link href="/jak-pisu-navody" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>Jak píšeme návody</Link>.
          </p>

          <h2 style={{ ...disp, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', letterSpacing: -1, margin: '0 0 12px' }}>Co Fakturo neumí</h2>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 12px' }}>
            Fakturo je fakturační služba v prohlížeči, ne účetnictví. Za tebe nevede daňovou evidenci a nezaručuje daňovou správnost dokladů; odpovědnost za údaje na faktuře zůstává na tobě.
          </p>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 12px' }}>
            Nestahuje pohyby z banky. Platby párujeme z výpisu, který nahraješ, a úhradu potvrzuješ ty. Nativní mobilní aplikaci Fakturo nemá, používá se v prohlížeči.
          </p>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: 0 }}>
            V zemích, kde je povinná elektronická fakturace přes státní systém, například v Itálii, Polsku nebo Portugalsku, ji Fakturo zatím neposkytuje. Podrobnosti jsou v <Link href="/obchodni-podminky" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>obchodních podmínkách</Link>.
          </p>
        </section>
      )}

      {/* Kdo za tím stojí — provozovatel, data, export, ukončení */}
      <section style={{ ...cont, padding: '0 32px 96px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 48, alignItems: 'start' }}>
          <div>
            <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('trustKicker')}</div>
            <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 3rem)', margin: 0, letterSpacing: -1.5 }}>{t('trustTitle')}</h2>
          </div>
          <dl style={{ margin: 0 }}>
            {trust.map(item => (
              <div key={item.title} style={{ padding: '20px 0', borderTop: `1px solid ${C.border}` }}>
                <dt style={{ fontSize: 16, fontWeight: 700, letterSpacing: -0.2, marginBottom: 6 }}>{item.title}</dt>
                <dd style={{ margin: 0, fontSize: 15, color: C.muted, lineHeight: 1.65 }}>{item.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Contact */}
      <section style={{ ...cont, padding: '96px 32px', textAlign: 'center' }}>
        <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 16px', letterSpacing: -1.5 }}>{t('contactTitle')}</h2>
        <p style={{ fontSize: 16, color: C.muted, margin: '0 0 32px', lineHeight: 1.6 }}>
          {t('contactText')}
        </p>
        <Link href="/kontakt" className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{
          background: C.primary, color: C.bg, padding: '13px 26px', borderRadius: 10,
          fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-block',
        }}>
          {t('contactCta')}
        </Link>
      </section>
    </div>
  )
}
