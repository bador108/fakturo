import type { Metadata } from 'next'
import { useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Zap, Users, Building2, BarChart2, Smartphone, Plug } from 'lucide-react'
import { ProductLinks } from '@/components/seo/ProductLinks'
import { AppScreenshot } from '@/components/seo/AppScreenshot'
import { JsonLd, breadcrumbs } from '@/components/seo/JsonLd'
import { Link } from '@/i18n/navigation'
import { alternates, localizedPath, OG_IMAGE } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { softwareApplicationJsonLd } from '@/lib/seo/product'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'featuresPage' })
  return {
    alternates: alternates(locale, '/funkce'),
    title: t('metaTitle'),
    description: t('metaDescription'),
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      url: localizedPath(locale, '/funkce'),
      type: 'website',
      siteName: 'Fakturo',
      images: [OG_IMAGE],
    },
  }
}

const C = {
  bg: '#ffffff', bgSoft: '#fafafa',
  fg: '#0c0c0e', fg2: '#1f1f23',
  muted: '#6b7280', muted2: '#9ca3af',
  border: '#ececef', borderStrong: '#d4d4d8',
  primary: '#15803d', primarySoft: '#dcfce7',
  green: '#16a34a', greenSoft: '#dcfce7',
  gold: '#EAB308', goldDark: '#A16207',
}
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }
const disp = { letterSpacing: -2, fontWeight: 600 }

function CheckItem({ text }: { text: string }) {
  return (
    <li style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0, marginTop: 2 }}>
        <circle cx="8" cy="8" r="8" fill={C.greenSoft} />
        <path d="M5 8L7 10L11 6" stroke={C.green} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span style={{ fontSize: 15, color: C.fg2, lineHeight: 1.55 }}>{text}</span>
    </li>
  )
}

const featureIcons = [
  <Zap key="zap" size={22} color={C.fg} />,
  <Users key="users" size={22} color={C.fg} />,
  <Building2 key="building" size={22} color={C.fg} />,
  <BarChart2 key="bar" size={22} color={C.fg} />,
  <Smartphone key="phone" size={22} color={C.fg} />,
  <Plug key="plug" size={22} color={C.fg} />,
]


type Group = { title: string; desc: string; items: string[] }

export default async function FunkcePage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  return <FunkceContent locale={locale} />
}

function FunkceContent({ locale }: { locale: Locale }) {
  const t = useTranslations('featuresPage')
  const features = t.raw('groups') as Group[]
  const featureList = features.flatMap(f => [f.title, ...f.items])
  const pagePath = localizedPath(locale, '/funkce')
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={softwareApplicationJsonLd({
        locale,
        description: t('metaDescription'),
        featureList,
      })} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: t('titleA'),
        itemListElement: features.map((f, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: f.title,
          description: f.desc,
        })),
      }} />
      <JsonLd data={breadcrumbs([{ name: t('kicker'), path: pagePath }])} />
      {/* Hero */}
      <section style={{ ...cont, padding: '96px 32px 80px', textAlign: 'center' }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{t('kicker')}</div>
        <h1 style={{ ...disp, fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 auto 16px', maxWidth: 860 }}>
          {t('titleA')}
        </h1>
        <p style={{ ...disp, fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', lineHeight: 1.15, letterSpacing: -1.5, margin: '0 auto 24px', maxWidth: 860, color: C.fg2, fontWeight: 600 }}>
          {t('titleB')}
        </p>
        <p style={{ fontSize: 19, lineHeight: 1.55, color: C.muted, margin: '0 auto 40px', maxWidth: 560 }}>
          {t('text')}
        </p>
        <Link href="/sign-up" className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{
          background: C.primary, color: C.bg, padding: '14px 28px', borderRadius: 10,
          fontSize: 15, fontWeight: 600, textDecoration: 'none',
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.15), 0 8px 20px ${C.primary}40`,
          display: 'inline-block',
        }}>
          {t('cta')}
        </Link>
      </section>

      {locale === 'cs' && (
        <div style={{ ...cont, maxWidth: 880, padding: '0 32px 40px' }}>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: 0 }}>
            Chceš si nejdřív vyzkoušet jednu fakturu? <Link href="/faktura-online-zdarma" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>Generátor faktur online zdarma</Link> funguje bez registrace.
            {' '}Funkce účtu porovnáš v <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>ceníku Fakturo</Link>.
          </p>
        </div>
      )}

      {/* Feature grid */}
      <section style={{ ...cont, padding: '0 32px 96px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 28 }}>
          {features.map((f, idx) => (
            <div key={f.title} style={{
              padding: 32, borderRadius: 16,
              border: `1px solid ${C.border}`, background: C.bg,
            }}>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: C.bgSoft, border: `1px solid ${C.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 20,
              }}>
                {featureIcons[idx]}
              </div>
              <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', letterSpacing: -0.4 }}>{f.title}</h2>
              <p style={{ fontSize: 14, color: C.muted, margin: '0 0 20px', lineHeight: 1.5 }}>{f.desc}</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {f.items.map(item => <CheckItem key={item} text={item} />)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {locale === 'cs' && (
        <section style={{ ...cont, maxWidth: 880, padding: '0 32px 96px' }}>
          <h2 style={{ ...disp, fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', letterSpacing: -1, margin: '0 0 24px' }}>Tři situace, ve kterých se Fakturo hodí</h2>

          <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', letterSpacing: -0.4 }}>OSVČ s pěti klienty</h3>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 20px' }}>
            Fakturuješ pěti stálým klientům? Tarif Zdarma ti na to stačí: neomezeně faktur, PDF, odeslání e-mailem a QR platba. Odběratele doplníš podle IČO z ARESu, takže jeho údaje nepřepisuješ. Šestého klienta už zvládne až Start. Rozdíly mezi tarify jsou v <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>ceníku</Link>.
          </p>
          <AppScreenshot
            src="/landing/app/editor-desktop.webp" width={1800} height={1250} maxWidth={816}
            alt="Editor faktury ve Fakturu: údaje odběratele s tlačítkem Doplnit z ARESu, tři položky se sazbou 21 %, souhrn se základem daně a DPH a QR platba"
            caption="Editor faktury: položky, součet a QR platba. Jména a údaje na snímku jsou smyšlené."
          />

          <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', letterSpacing: -0.4 }}>Exporty pro účetní</h3>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: '0 0 20px' }}>
            Faktury a klienty stáhneš v CSV v každém plánu, každou fakturu v PDF. Od plánu Start přibývá export do Pohody, ISDOC a UBL a odkaz pro účetní: přes něj si podklady stáhne sama, bez přihlášení, a odkaz můžeš kdykoli zrušit. Které funkce jsou v jakém plánu, najdeš v <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>porovnání tarifů v ceníku</Link>.
          </p>
          <AppScreenshot
            src="/landing/app/matching-desktop.webp" width={1800} height={1250} maxWidth={816}
            alt="Nastavení ve Fakturu: párování plateb z bankovního výpisu a export dat do CSV, Pohody XML, ISDOC a UBL s možností vytvořit odkaz pro účetní"
            caption="Párování plateb z výpisu a export dat v nastavení. Údaje na snímku jsou smyšlené."
          />

          <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', letterSpacing: -0.4 }}>Faktík</h3>
          <p style={{ fontSize: 17, color: C.muted, lineHeight: 1.7, margin: 0 }}>
            Faktík je asistent v chatu. Napíšeš, komu a za co chceš fakturovat, a on z toho připraví návrh faktury. Když něco chybí, doptá se. Návrh zkontroluješ a do účtu se uloží jako koncept až po tvém potvrzení.
          </p>
        </section>
      )}

      <ProductLinks locale={locale} />

      {/* Bottom CTA */}
      <section style={{ padding: '0 32px 96px' }}>
        <div style={{
          ...cont,
          background: C.bgSoft, border: `1px solid ${C.border}`,
          borderRadius: 20, padding: '64px 48px', textAlign: 'center',
        }}>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 16px', letterSpacing: -1.5 }}>
            {t('ctaTitle')}
          </h2>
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
