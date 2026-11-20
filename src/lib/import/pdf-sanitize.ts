import type { ImportParty } from './types'
import { cleanDic, cleanIco, cleanText, parseDate } from './parse-utils'

// Limity importu PDF. Vercel pustí do funkce tělo požadavku jen do ~4,5 MB, proto se PDF nahrávají po jednom.
export const PDF_MAX_BYTES = 4 * 1024 * 1024
export const PDF_MAX_FILES = 20
export const PDF_MIME = 'application/pdf'

// Soubor musí být opravdu PDF: typ od prohlížeče nestačí, kontroluje se i hlavička souboru.
export function looksLikePdf(bytes: Uint8Array): boolean {
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024))
  return head.includes('%PDF-')
}

export interface PdfInvoiceInput {
  invoice_number: string
  issue_date: string
  due_date: string
  client: ImportParty
  total: number
  subtotal?: number
  vat_amount?: number
  currency: string
  variable_symbol?: string
}

const round2 = (n: number) => Math.round(n * 100) / 100
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e10 ? v : null)
const str = (v: unknown, max: number) => (typeof v === 'string' ? cleanText(v, max) : undefined)

// Serverová kontrola potvrzených údajů z formuláře. Povinné jsou číslo, obě data, odběratel, částka a měna;
// nic se nedopočítává ani nehádá.
export function sanitizePdfInvoice(v: unknown): PdfInvoiceInput | null {
  if (!v || typeof v !== 'object') return null
  const i = v as Record<string, unknown>
  const number = str(i.invoice_number, 60)
  const issue = typeof i.issue_date === 'string' ? parseDate(i.issue_date) : null
  const due = typeof i.due_date === 'string' ? parseDate(i.due_date) : null
  const name = str(i.client_name, 200)
  const total = num(i.total)
  const currency = typeof i.currency === 'string' && /^[A-Z]{3}$/.test(i.currency) ? i.currency : null
  if (!number || !issue || !due || !name || total == null || total < 0 || !currency) return null

  const subtotal = num(i.subtotal)
  const vat = num(i.vat_amount)
  // Rozpis se bere jen celý a jen když sedí s celkem; jinak se neuloží vůbec.
  const split = subtotal != null && vat != null && subtotal >= 0 && vat >= 0 && Math.abs(subtotal + vat - total) <= 0.05
  return {
    invoice_number: number,
    issue_date: issue,
    due_date: due,
    client: { name, ico: cleanIco(str(i.client_ico, 20)), dic: cleanDic(str(i.client_dic, 20)) },
    total: round2(total),
    subtotal: split ? round2(subtotal) : undefined,
    vat_amount: split ? round2(vat) : undefined,
    currency,
    variable_symbol: str(i.variable_symbol, 20),
  }
}
