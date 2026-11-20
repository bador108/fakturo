import { parseNumber } from './parse-utils'
import type { PdfInvoiceFields } from './pdf-invoice'

// Formulář k potvrzení údajů z jednoho PDF. Všechno jsou texty z políček; co parser nenašel, je prázdné.
export const PDF_FORM_KEYS = [
  'invoice_number', 'variable_symbol', 'issue_date', 'due_date', 'client_name', 'client_ico', 'client_dic',
  'total', 'currency', 'subtotal', 'vat_amount',
] as const
export type PdfFormKey = typeof PDF_FORM_KEYS[number]
export type PdfForm = Record<PdfFormKey, string>

export const PDF_REQUIRED: readonly PdfFormKey[] = ['invoice_number', 'issue_date', 'due_date', 'client_name', 'total', 'currency']
export const PDF_CURRENCIES = ['CZK', 'EUR', 'USD', 'GBP', 'PLN'] as const

export function emptyPdfForm(): PdfForm {
  return Object.fromEntries(PDF_FORM_KEYS.map(k => [k, ''])) as PdfForm
}

export function formFromFields(fields: PdfInvoiceFields, formatNumber: (n: number) => string): { form: PdfForm; recognized: PdfFormKey[] } {
  const form = emptyPdfForm()
  const recognized: PdfFormKey[] = []
  for (const key of PDF_FORM_KEYS) {
    const v = fields[key]
    if (v === undefined || v === null || v === '') continue
    form[key] = typeof v === 'number' ? formatNumber(v) : String(v)
    recognized.push(key)
  }
  return { form, recognized }
}

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)

// Povinné údaje, které chybí nebo nejdou přečíst.
export function missingFields(form: PdfForm): PdfFormKey[] {
  return PDF_REQUIRED.filter(k => {
    const v = form[k].trim()
    if (!v) return true
    if (k === 'issue_date' || k === 'due_date') return !isDate(v)
    if (k === 'total') return parseNumber(v) == null
    return false
  })
}

// Základ a DPH se posílají jen oba najednou; jednotlivě by nešly zkontrolovat proti celku.
export function payloadFromForm(form: PdfForm) {
  const subtotal = parseNumber(form.subtotal)
  const vat = parseNumber(form.vat_amount)
  return {
    invoice_number: form.invoice_number.trim(),
    issue_date: form.issue_date,
    due_date: form.due_date,
    client_name: form.client_name.trim(),
    client_ico: form.client_ico.trim(),
    client_dic: form.client_dic.trim(),
    variable_symbol: form.variable_symbol.trim(),
    currency: form.currency,
    total: parseNumber(form.total),
    ...(subtotal != null && vat != null ? { subtotal, vat_amount: vat } : {}),
  }
}
