import { getCountry } from '@/lib/countries'
import { formatSpayd } from '@/lib/spayd'

interface QrInvoice {
  sender_iban?: string | null
  sender_name?: string | null
  sender_country?: string | null
  total: number
  currency: string
  invoice_number: string
  variable_symbol?: string | null
}

// QR platba podle země dodavatele: česká QR Platba (SPD) pro Česko, evropská SEPA QR (EPC, „GiroCode“)
// pro faktury v eurech ze zemí, kde ji banky čtou. Jinak null — třeba USA nebo Británie QR platby nemají.
export function buildQrPayload(invoice: QrInvoice): string | null {
  if (!invoice.sender_iban) return null
  const iban = invoice.sender_iban.replace(/\s/g, '').toUpperCase()
  const amount = Number(invoice.total).toFixed(2)
  const qr = getCountry(invoice.sender_country ?? 'CZ').paymentQr

  if (qr === 'spayd' && (invoice.currency === 'CZK' || invoice.currency === 'EUR')) {
    // Ponecháváme i prázdný X-VS, aby se nezměnil stávající kód na už vystavených PDF.
    return formatSpayd({ ACC: iban, AM: amount, CC: invoice.currency, 'X-VS': invoice.variable_symbol ?? '', MSG: `Faktura ${invoice.invoice_number}` })
  }

  if (qr === 'epc' && invoice.currency === 'EUR' && /^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(iban)) {
    const name = (invoice.sender_name ?? '').slice(0, 70)
    const reference = `${invoice.invoice_number}${invoice.variable_symbol ? ` ${invoice.variable_symbol}` : ''}`.slice(0, 140)
    // EPC069-12 verze 002: BIC je v EHP nepovinný, řádky v pevném pořadí.
    return ['BCD', '002', '1', 'SCT', '', name, iban, `EUR${amount}`, '', '', reference].join('\n')
  }

  return null
}

export const PUBLIC_TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
