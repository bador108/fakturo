import { localizedPath } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { PRICES } from '@/lib/pricing'

export const SITE_URL = 'https://fakturo.online'
export const ORGANIZATION_ID = `${SITE_URL}/#organization`
export const SOFTWARE_ID = `${SITE_URL}/#software`

// Údaje provozovatele už zveřejněné na /o-nas, v FAQ a v obchodních podmínkách.
// Ulice a PSČ v repu nejsou — do schema je nedoplňujeme.
export const OPERATOR_NAME = 'Jiří Zahrádka'
export const OPERATOR_ICO = '29695759'
export const FOUNDER_ID = `${SITE_URL}/#founder`

export function organizationJsonLd() {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: 'Fakturo',
    legalName: OPERATOR_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    email: 'support@fakturo.online',
    identifier: { '@type': 'PropertyValue', name: 'IČO', value: OPERATOR_ICO },
    founder: { '@type': 'Person', '@id': FOUNDER_ID, name: OPERATOR_NAME, url: `${SITE_URL}/o-nas` },
    // Oficiální profily — další sítě doplníme, až je majitel potvrdí.
    sameAs: ['https://www.tiktok.com/@fakturo.online'],
    address: { '@type': 'PostalAddress', addressCountry: 'CZ' },
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'support@fakturo.online', availableLanguage: ['cs', 'en'] },
  }
}

/**
 * Odkaz na provozovatele, který Google umí přečíst i na stránce bez celé entity Organization.
 * Samotné { '@id': … } míří na uzel, který je jen na homepage; Google @id mezi stránkami nespojuje,
 * takže provider/mainEntity zůstával bez typu a jména. Stejné @id drží entity propojené.
 */
export function organizationRef() {
  const { name, url } = organizationJsonLd()
  return { '@type': 'Organization', '@id': ORGANIZATION_ID, name, url }
}

export function personJsonLd() {
  return {
    '@type': 'Person',
    '@id': FOUNDER_ID,
    name: OPERATOR_NAME,
    url: `${SITE_URL}/o-nas`,
    jobTitle: 'Zakladatel',
    worksFor: { '@id': ORGANIZATION_ID },
  }
}

// Stejný zdroj cen pro ceník, homepage i schema. Jde o měsíční platbu, ne roční slevu.
export function planOffers(locale: Locale) {
  return (['free', 'start', 'pro'] as const).map(tier => ({
    '@type': 'Offer',
    name: PRICES[tier].name,
    price: String(PRICES[tier].monthly),
    priceCurrency: 'CZK',
    url: `${SITE_URL}${localizedPath(locale, '/cenik')}`,
  }))
}

// Stejná entita SoftwareApplication na homepage, /funkce, /cenik i vstupních stránkách.
// Ceny vždy z planOffers / PRICES. URL entity je kanonická adresa webu, ne adresa konkrétní stránky.
export function softwareApplicationJsonLd(opts: {
  locale: Locale
  description?: string
  featureList?: string[]
  applicationSubCategory?: string
  inLanguage?: string
  image?: string
  screenshot?: string
  operatingSystem?: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': SOFTWARE_ID,
    name: 'Fakturo',
    url: SITE_URL,
    applicationCategory: 'BusinessApplication',
    operatingSystem: opts.operatingSystem ?? 'Web',
    inLanguage: opts.inLanguage ?? opts.locale,
    ...(opts.applicationSubCategory ? { applicationSubCategory: opts.applicationSubCategory } : {}),
    ...(opts.image ? { image: opts.image } : {}),
    ...(opts.screenshot ? { screenshot: opts.screenshot } : {}),
    ...(opts.description ? { description: opts.description } : {}),
    ...(opts.featureList ? { featureList: opts.featureList } : {}),
    provider: organizationRef(),
    offers: planOffers(opts.locale),
  }
}
