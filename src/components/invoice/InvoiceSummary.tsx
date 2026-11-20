'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useTranslations } from 'next-intl'
import { useFormat } from '@/components/i18n/AppCountry'
import { buildQrPayload } from '@/lib/invoiceQr'
import type { InvoiceFormData } from '@/types'

interface InvoiceSummaryProps {
  form: InvoiceFormData
  subtotal: number
  total: number
  vatBreakdown: { rate: number; vat: number }[]
  vatName: string
  // Kurzy ČNB (Kč za 1 jednotku měny) — přepočet do domácí měny uživatele
  cnbRates: Record<string, number>
  // Kurzy ČNB už doběhly (i neúspěšně) — teprve pak má smysl hlásit chybějící kurz
  cnbLoaded?: boolean
}

// Součty, přepočet do domácí měny a QR platba podle země dodavatele.
export function InvoiceSummary({ form, subtotal, total, vatBreakdown, vatName, cnbRates, cnbLoaded = false }: InvoiceSummaryProps) {
  const t = useTranslations('invoiceForm')
  const { money, country } = useFormat()
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null)

  const variableSymbol = form.variable_symbol || form.invoice_number.replace(/\D/g, '')
  useEffect(() => {
    const payload = total ? buildQrPayload({ ...form, total, variable_symbol: variableSymbol }) : null
    if (!payload) { setQrDataUrl(null); return }
    QRCode.toDataURL(payload, { width: 140, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.sender_iban, form.sender_name, form.sender_country, form.currency, form.invoice_number, variableSymbol, total])

  // Křížový kurz přes ČNB: CZK/EUR ÷ CZK/USD = USD za 1 EUR
  const home = country.currency
  const rateOf = (c: string) => (c === 'CZK' ? 1 : cnbRates[c])
  const crossRate = form.currency !== home && rateOf(form.currency) && rateOf(home)
    ? rateOf(form.currency) / rateOf(home)
    : null
  const payable = form.vat_payer && !form.reverse_charge ? total : subtotal
  // Český plátce DPH s fakturou v cizí měně musí uvést DPH i v Kč kurzem ČNB (§ 4 odst. 5 ZDPH).
  // Když kurz chybí, faktura by přepočet tiše vynechala — proto varování.
  const cnbRateMissing = cnbLoaded && form.currency !== 'CZK' && form.vat_payer && !form.reverse_charge
    && form.sender_country === 'CZ' && !(cnbRates[form.currency] > 0)

  return (
    <>
      <div className="mt-4 flex flex-col items-end gap-1 text-sm">
        {form.vat_payer && (
          <>
            <div className="flex gap-4 text-slate-400">
              <span>{t('vatBase', { vat: vatName })}</span>
              <span className="min-w-[7rem] text-right font-mono">{money(subtotal, form.currency)}</span>
            </div>
            {form.reverse_charge ? (
              <div className="flex gap-4 text-amber-600 text-xs">
                <span>{t('reverseCharge')}</span>
              </div>
            ) : (
              vatBreakdown.map(b => (
                <div key={b.rate} className="flex gap-4 text-slate-400">
                  <span>{t('vatRow', { vat: vatName, rate: b.rate })}</span>
                  <span className="min-w-[7rem] text-right font-mono">{money(b.vat, form.currency)}</span>
                </div>
              ))
            )}
          </>
        )}
        <div className="flex gap-4 font-bold text-slate-900 text-base border-t border-slate-100 pt-2 mt-1">
          <span>{t('total')}</span>
          <span className="min-w-[7rem] text-right font-mono">{money(payable, form.currency)}</span>
        </div>
        {cnbRateMissing && (
          <p role="status" className="mt-1 max-w-sm text-right text-xs text-amber-700">{t('cnbRateMissing', { currency: form.currency })}</p>
        )}
        {crossRate && (
          <div className="flex gap-4 text-xs text-slate-400 mt-1">
            <span>{t('approxHome', { currency: home, rate: crossRate.toFixed(3) })}</span>
            <span className="min-w-[7rem] text-right font-mono">{money(payable * crossRate, home)}</span>
          </div>
        )}
      </div>

      {qrDataUrl && (
        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrDataUrl} alt={t('qr')} width={100} height={100} className="rounded-lg border border-slate-100" />
          <div>
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">{t('qr')}</p>
            <p className="text-xs text-slate-400">{t('qrHint')}</p>
            {form.sender_iban && <p className="text-xs text-slate-500 mt-1 font-mono">{form.sender_iban}</p>}
          </div>
        </div>
      )}
    </>
  )
}
