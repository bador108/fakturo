import { getTranslations } from 'next-intl/server'
import { COUNTRIES, LOCALE_DEFAULT_COUNTRY, getCountry, isLocale, type CountryConfig, type Locale } from '@/lib/countries'

// Jazyk a formát faktury (PDF, veřejný odkaz, e-mail s fakturou).
// Jazyk dokladu: vybraný u faktury → jazyk uživatele → čeština. Popisky IČO/DIČ a zákonné poznámky
// jsou podle země dodavatele; když je faktura v jiném jazyce než země, použijí se obecné přeložené popisky.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DocT = (key: any, values?: any) => string

export interface InvoiceDocContext {
  locale: Locale
  formatLocale: string
  t: DocT
  sender: CountryConfig
  client: CountryConfig
  idLabels: (side: 'sender' | 'client') => { company: string; vat: string | null }
  vatExemptNote: string
  reverseChargeNote: string
}

// en-US jen pro americké dodavatele, jinak britský formát (1 Oct 2026, £/€ vpředu).
function docFormatLocale(locale: Locale, sender: CountryConfig): string {
  if (sender.locale === locale) return sender.formatLocale
  if (locale === 'en') return sender.code === 'US' ? 'en-US' : 'en-GB'
  return COUNTRIES[LOCALE_DEFAULT_COUNTRY[locale]].formatLocale
}

const LEGAL_REF = /§|art\.|Art\.|commi|CGI|UStG|KOR|CIVA/

export async function getInvoiceDocContext(
  invoice: { language?: string | null; sender_country?: string | null; client_country?: string | null },
  fallbackLocale: Locale = 'cs',
): Promise<InvoiceDocContext> {
  const locale: Locale = isLocale(invoice.language) ? invoice.language : fallbackLocale
  const sender = getCountry(invoice.sender_country)
  const client = getCountry(invoice.client_country)
  const t = (await getTranslations({ locale, namespace: 'invoiceDoc' })) as unknown as DocT

  // Poznámka v jazyce země, pokud je faktura v jejím jazyce; jinak přeložená, u odkazu na zákon i s originálem.
  const note = (native: string | null, genericKey: string) => {
    const generic = t(genericKey)
    if (!native) return generic
    if (sender.locale === locale) return native
    return LEGAL_REF.test(native) ? `${generic} (${native})` : generic
  }

  return {
    locale,
    formatLocale: docFormatLocale(locale, sender),
    t,
    sender,
    client,
    idLabels: side => {
      const c = side === 'sender' ? sender : client
      if (c.locale === locale) return { company: c.companyIdLabel, vat: c.vatIdLabel }
      return { company: t('companyId'), vat: t('vatId') }
    },
    vatExemptNote: note(sender.vatExemptNote, 'vatExempt'),
    reverseChargeNote: note(sender.reverseChargeNote, 'reverseCharge'),
  }
}
