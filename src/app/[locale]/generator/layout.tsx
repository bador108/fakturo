import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs } from '@/components/seo/JsonLd'
import { IntlScope } from '@/components/i18n/IntlScope'
import { GeneratorGuideCs } from '@/components/generator/GeneratorGuideCs'
import { alternates, localizedPath } from '@/i18n/seo'
import { isLocale, type Locale } from '@/lib/countries'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const locale: Locale = isLocale(params.locale) ? params.locale : 'cs'
  const t = await getTranslations({ locale, namespace: 'generator' })
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: alternates(locale, '/generator'),
  }
}

export default async function GeneratorLayout({ children, params: paramsPromise }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const params = await paramsPromise
  const locale: Locale = isLocale(params.locale) ? params.locale : 'cs'
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'generator' })
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: t('appName'),
    url: `https://fakturo.online${locale === 'cs' ? '' : `/${locale}`}/generator`,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: locale,
    isAccessibleForFree: true,
    description: t('metaDescription'),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'CZK' },
    provider: { '@id': 'https://fakturo.online/#organization' },
  }
  return (
    <IntlScope namespaces={['generator', 'invoiceForm']}>
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbs([{ name: t('breadcrumb'), path: localizedPath(locale, '/generator') }])} />
      {children}
      {locale === 'cs' && <GeneratorGuideCs />}
    </IntlScope>
  )
}
