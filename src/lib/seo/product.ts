import { localizedPath } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { PRICES } from '@/lib/pricing'

export const SITE_URL = 'https://fakturo.online'
export const ORGANIZATION_ID = `${SITE_URL}/#organization`
export const SOFTWARE_ID = `${SITE_URL}/#software`

// Stejný zdroj cen pro ceník, homepage i schema. Jde o měsíční platbu, ne roční slevu.
export function planOffers(locale: Locale) {
  return (['free', 'start', 'pro'] as const).map(tier => ({
    '@type': 'Offer',
    name: PRICES[tier].name,
    price: String(PRICES[tier].monthly),
    priceCurrency: 'CZK',
    url: `${SITE_URL}${localizedPath(locale, '/cenik')}`,
    ...(PRICES[tier].monthly > 0 && {
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: PRICES[tier].monthly,
        priceCurrency: 'CZK',
        unitText: 'MONTH',
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
      },
    }),
  }))
}
