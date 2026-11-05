import type { Metadata } from 'next'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { alternates, localizedPath, OG_IMAGE } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { JsonLd, breadcrumbs, contactPage } from '@/components/seo/JsonLd'
import { SITE_URL } from '@/lib/seo/product'
import { ContactForm } from './ContactForm'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'contactPage' })
  return {
    alternates: alternates(locale, '/kontakt'),
    title: t('metaTitle'),
    description: t('metaDescription'),
    openGraph: {
      title: t('metaTitle'),
      description: t('metaDescription'),
      url: localizedPath(locale, '/kontakt'),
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
  primary: '#15803d',
}
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }
const disp = { letterSpacing: -2, fontWeight: 600 }

export default async function KontaktPage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  return <Content />
}

function Content() {
  const t = useTranslations('contactPage')
  const locale = useLocale() as Locale
  const pagePath = localizedPath(locale, '/kontakt')
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={contactPage(t('title'), t('metaDescription'), `${SITE_URL}${pagePath}`)} />
      <JsonLd data={breadcrumbs([{ name: t('kicker'), path: pagePath }])} />
      {/* Hero */}
      <section style={{ ...cont, padding: '96px 32px 80px' }}>
        <div style={{ maxWidth: 640 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{t('kicker')}</div>
          <h1 style={{ ...disp, fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 0 24px' }}>
            {t('title')}
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.65, color: C.muted, margin: 0 }}>
            {t('text')}
          </p>
        </div>
      </section>

      <section style={{ ...cont, padding: '0 32px 96px' }}>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-10 md:gap-16" style={{ alignItems: 'start' }}>
          {/* Contact info */}
          <div>
            <div style={{ marginBottom: 40 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1, color: C.muted }}>{t('email')}</div>
              <a href="#kontaktni-formular" style={{ fontSize: 16, color: C.primary, textDecoration: 'none', fontWeight: 500 }}>
                support@fakturo.online
              </a>
            </div>
            <div style={{ marginBottom: 40 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1, color: C.muted }}>{t('responseTime')}</div>
              <div style={{ fontSize: 15, color: C.fg2, lineHeight: 1.6 }}>{t('responseTimeValue')}</div>
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1, color: C.muted }}>{t('seat')}</div>
              <div style={{ fontSize: 15, color: C.fg2, lineHeight: 1.7 }}>
                Fakturo<br />
                {t('seatValue')}
              </div>
            </div>
          </div>

          {/* Form */}
          <div id="kontaktni-formular" style={{ padding: 40, borderRadius: 16, border: `1px solid ${C.border}`, background: C.bg, scrollMarginTop: 96 }}>
            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  )
}
