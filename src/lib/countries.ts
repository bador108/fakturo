// Jediný zdroj pravdy o zemích: jazyk rozhraní, měna, sazby DPH, označení identifikátorů na faktuře,
// zákonné poznámky a co v dané zemi (ne)umíme. Texty poznámek jsou v jazyce země, protože odkazují
// na tamní zákon. Sazby DPH ověřené k roku 2026 (Tax Foundation / Eurofiscalis, září 2026).

export const LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'cs'

export const COUNTRY_CODES = ['CZ', 'SK', 'US', 'GB', 'IE', 'DE', 'AT', 'FR', 'ES', 'IT', 'PL', 'NL', 'PT'] as const
export type CountryCode = (typeof COUNTRY_CODES)[number]
export const DEFAULT_COUNTRY: CountryCode = 'CZ'

export type Currency = 'CZK' | 'EUR' | 'USD' | 'GBP' | 'PLN'

// Povinná elektronická fakturace přes státní systém — PDF faktura tam sama o sobě nestačí.
export interface EInvoicing {
  status: 'required' | 'upcoming'
  system: string
  since: string // ISO datum, od kdy platí pro běžné OSVČ / freelancery
}

export interface CountryConfig {
  code: CountryCode
  locale: Locale
  formatLocale: string // BCP 47 pro čísla, data a měny (en-US vs en-GB)
  currency: Currency
  // Sazby DPH v %, první je základní. US nemá DPH (sales tax se u služeb většinou neúčtuje).
  vatRates: number[]
  vatName: string // jak se daň jmenuje na faktuře
  companyIdLabel: string // IČO a jeho obdoby
  vatIdLabel: string | null // DIČ / VAT ID; null = v zemi není
  // Poznámka na faktuře, když dodavatel není plátce DPH (osvobození malých podnikatelů).
  vatExemptNote: string | null
  reverseChargeNote: string
  registry: 'ares' | null // automatické doplnění firmy podle IČO
  paymentQr: 'spayd' | 'epc' | null // CZ QR Platba / EU SEPA QR (GiroCode)
  eInvoicing: EInvoicing | null
}

export const COUNTRIES: Record<CountryCode, CountryConfig> = {
  CZ: {
    code: 'CZ', locale: 'cs', formatLocale: 'cs-CZ', currency: 'CZK',
    vatRates: [21, 12, 0], vatName: 'DPH',
    companyIdLabel: 'IČO', vatIdLabel: 'DIČ',
    vatExemptNote: 'Dodavatel není plátcem DPH.',
    reverseChargeNote: 'Daň odvede zákazník (přenesená daňová povinnost, § 92a zákona o DPH).',
    registry: 'ares', paymentQr: 'spayd', eInvoicing: null,
  },
  SK: {
    code: 'SK', locale: 'sk', formatLocale: 'sk-SK', currency: 'EUR',
    vatRates: [23, 19, 5, 0], vatName: 'DPH',
    companyIdLabel: 'IČO', vatIdLabel: 'IČ DPH',
    vatExemptNote: 'Dodávateľ nie je platiteľom DPH.',
    reverseChargeNote: 'Prenesenie daňovej povinnosti (§ 69 ods. 12 zákona o DPH).',
    registry: null, paymentQr: null, eInvoicing: null,
  },
  US: {
    code: 'US', locale: 'en', formatLocale: 'en-US', currency: 'USD',
    vatRates: [0], vatName: 'Sales tax',
    companyIdLabel: 'EIN', vatIdLabel: null,
    vatExemptNote: null,
    reverseChargeNote: 'Reverse charge: VAT to be accounted for by the recipient.',
    registry: null, paymentQr: null, eInvoicing: null,
  },
  GB: {
    code: 'GB', locale: 'en', formatLocale: 'en-GB', currency: 'GBP',
    vatRates: [20, 5, 0], vatName: 'VAT',
    companyIdLabel: 'Company number', vatIdLabel: 'VAT number',
    vatExemptNote: null,
    reverseChargeNote: 'Reverse charge: customer to account for VAT to HMRC.',
    registry: null, paymentQr: null, eInvoicing: null,
  },
  IE: {
    code: 'IE', locale: 'en', formatLocale: 'en-IE', currency: 'EUR',
    vatRates: [23, 13.5, 9, 0], vatName: 'VAT',
    companyIdLabel: 'CRO number', vatIdLabel: 'VAT number',
    vatExemptNote: null,
    reverseChargeNote: 'Reverse charge – Article 196 of Council Directive 2006/112/EC.',
    registry: null, paymentQr: 'epc', eInvoicing: null,
  },
  DE: {
    code: 'DE', locale: 'de', formatLocale: 'de-DE', currency: 'EUR',
    vatRates: [19, 7, 0], vatName: 'USt.',
    companyIdLabel: 'Steuernummer', vatIdLabel: 'USt-IdNr.',
    vatExemptNote: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.',
    reverseChargeNote: 'Steuerschuldnerschaft des Leistungsempfängers (Reverse Charge).',
    registry: null, paymentQr: 'epc',
    eInvoicing: { status: 'upcoming', system: 'XRechnung / ZUGFeRD', since: '2027-01-01' },
  },
  AT: {
    code: 'AT', locale: 'de', formatLocale: 'de-AT', currency: 'EUR',
    vatRates: [20, 13, 10, 0], vatName: 'USt.',
    companyIdLabel: 'Steuernummer', vatIdLabel: 'UID-Nr.',
    vatExemptNote: 'Umsatzsteuerfrei aufgrund der Kleinunternehmerregelung gemäß § 6 Abs. 1 Z 27 UStG.',
    reverseChargeNote: 'Übergang der Steuerschuld auf den Leistungsempfänger (Reverse Charge).',
    registry: null, paymentQr: 'epc', eInvoicing: null,
  },
  FR: {
    code: 'FR', locale: 'fr', formatLocale: 'fr-FR', currency: 'EUR',
    vatRates: [20, 10, 5.5, 2.1, 0], vatName: 'TVA',
    companyIdLabel: 'SIRET', vatIdLabel: 'N° TVA intracommunautaire',
    vatExemptNote: 'TVA non applicable, art. 293 B du CGI.',
    reverseChargeNote: 'Autoliquidation – article 283-2 du CGI.',
    registry: null, paymentQr: 'epc',
    eInvoicing: { status: 'upcoming', system: 'Plateforme agréée (PA)', since: '2027-09-01' },
  },
  ES: {
    code: 'ES', locale: 'es', formatLocale: 'es-ES', currency: 'EUR',
    vatRates: [21, 10, 4, 0], vatName: 'IVA',
    companyIdLabel: 'NIF', vatIdLabel: 'NIF-IVA',
    vatExemptNote: null,
    reverseChargeNote: 'Inversión del sujeto pasivo.',
    registry: null, paymentQr: 'epc',
    eInvoicing: { status: 'upcoming', system: 'VeriFactu', since: '2027-07-01' },
  },
  IT: {
    code: 'IT', locale: 'it', formatLocale: 'it-IT', currency: 'EUR',
    vatRates: [22, 10, 5, 4, 0], vatName: 'IVA',
    companyIdLabel: 'Codice fiscale', vatIdLabel: 'Partita IVA',
    vatExemptNote: 'Operazione effettuata ai sensi dell’art. 1, commi da 54 a 89, della Legge n. 190/2014 – regime forfettario.',
    reverseChargeNote: 'Inversione contabile – art. 7-ter DPR 633/72.',
    registry: null, paymentQr: 'epc',
    eInvoicing: { status: 'required', system: 'SdI (FatturaPA)', since: '2019-01-01' },
  },
  PL: {
    code: 'PL', locale: 'pl', formatLocale: 'pl-PL', currency: 'PLN',
    vatRates: [23, 8, 5, 0], vatName: 'VAT',
    companyIdLabel: 'REGON', vatIdLabel: 'NIP',
    vatExemptNote: 'Zwolnienie podmiotowe z VAT – art. 113 ust. 1 ustawy o VAT.',
    reverseChargeNote: 'Odwrotne obciążenie.',
    registry: null, paymentQr: null,
    eInvoicing: { status: 'required', system: 'KSeF', since: '2026-04-01' },
  },
  NL: {
    code: 'NL', locale: 'nl', formatLocale: 'nl-NL', currency: 'EUR',
    vatRates: [21, 9, 0], vatName: 'btw',
    companyIdLabel: 'KvK-nummer', vatIdLabel: 'Btw-id',
    vatExemptNote: 'Vrijgesteld van btw op grond van de kleineondernemersregeling (KOR).',
    reverseChargeNote: 'Btw verlegd.',
    registry: null, paymentQr: 'epc', eInvoicing: null,
  },
  PT: {
    code: 'PT', locale: 'pt', formatLocale: 'pt-PT', currency: 'EUR',
    vatRates: [23, 13, 6, 0], vatName: 'IVA',
    companyIdLabel: 'NIF', vatIdLabel: 'NIF (IVA)',
    vatExemptNote: 'IVA – regime de isenção (art. 53.º do CIVA).',
    reverseChargeNote: 'IVA – autoliquidação.',
    registry: null, paymentQr: 'epc',
    eInvoicing: { status: 'required', system: 'Software certificado AT', since: '2013-01-01' },
  },
}

// Výchozí země pro jazyk, když člověk zemi ještě nevybral.
export const LOCALE_DEFAULT_COUNTRY: Record<Locale, CountryCode> = {
  cs: 'CZ', sk: 'SK', en: 'US', de: 'DE', fr: 'FR', es: 'ES', it: 'IT', pl: 'PL', nl: 'NL', pt: 'PT',
}

// Názvy jazyků vždy v daném jazyce — v přepínači je člověk pozná, i když nerozumí aktuálnímu.
export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  cs: 'Čeština', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español',
  it: 'Italiano', pl: 'Polski', nl: 'Nederlands', pt: 'Português', sk: 'Slovenčina',
}

export const COUNTRY_COOKIE = 'fakturo_country'
export const LOCALE_COOKIE = 'fakturo_locale'

export function isLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (LOCALES as readonly string[]).includes(v)
}

export function isCountryCode(v: unknown): v is CountryCode {
  return typeof v === 'string' && (COUNTRY_CODES as readonly string[]).includes(v)
}

export function getCountry(code: string | null | undefined): CountryConfig {
  return isCountryCode(code) ? COUNTRIES[code] : COUNTRIES[DEFAULT_COUNTRY]
}

// Kód z hlavičky prohlížeče nebo geo-IP → nejbližší podporovaná země (např. de-CH → DE, en-CA → US).
export function countryFromLanguageTag(tag: string): CountryCode | null {
  const [lang, region] = tag.toLowerCase().split(/[-_]/)
  const up = region?.toUpperCase()
  if (up && isCountryCode(up) && COUNTRIES[up].locale === lang) return up
  if (isLocale(lang)) return LOCALE_DEFAULT_COUNTRY[lang]
  return null
}
