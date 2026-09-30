'use client'

import { useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getCountry, type CountryConfig, type Locale } from '@/lib/countries'

// Pravidla faktury podle země dodavatele a odběratele: sazby a název DPH, označení IČO/DIČ,
// ARES jen pro Česko. Názvy z konfigurace země se použijí, jen když sedí s jazykem rozhraní
// (německý uživatel uvidí „USt-IdNr.“, český uživatel s německým klientem obecné „DIČ“).
export function useInvoiceCountry(senderCode: string, clientCode: string) {
  const locale = useLocale() as Locale
  const t = useTranslations('invoiceForm')

  return useMemo(() => {
    const sender = getCountry(senderCode)
    const client = getCountry(clientCode)
    const native = (c: CountryConfig) => c.locale === locale
    const idLabels = (c: CountryConfig) => ({
      company: native(c) ? c.companyIdLabel : t('companyId'),
      vat: c.vatIdLabel === null ? null : native(c) ? c.vatIdLabel : t('vatId'),
    })
    return {
      sender,
      client,
      // USA DPH nemají (sales tax u služeb se většinou neúčtuje)
      hasVat: sender.vatIdLabel !== null,
      vatName: native(sender) ? sender.vatName : t('vat'),
      vatRates: sender.vatRates,
      senderIds: idLabels(sender),
      clientIds: idLabels(client),
      regionName: (code: string) => {
        try { return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code } catch { return code }
      },
    }
  }, [senderCode, clientCode, locale, t])
}
