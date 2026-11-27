import { validateIban } from '@/lib/iban'

// Formát QR Platby (SPAYD) verze 1.0 podle standardu České bankovní asociace.
// Klíče v doporučeném pořadí; prázdné volitelné údaje se vynechávají.

const KEY_ORDER = ['ACC', 'AM', 'CC', 'DT', 'X-VS', 'MSG', 'RN'] as const
const MSG_MAX = 60
const RN_MAX = 35

export type SpaydFields = {
  ACC: string
  AM?: string
  CC?: string
  DT?: string
  MSG?: string
  'X-VS'?: string
  RN?: string
}

export type SpaydInput = {
  iban: string
  amount?: number | null
  currency?: string
  variableSymbol?: string
  message?: string
  dueDate?: string
  recipientName?: string
}

export function sanitizeSpaydValue(value: string, max: number): string {
  return value.replace(/[*\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

export function formatSpayd(fields: SpaydFields): string {
  const parts = ['SPD', '1.0']
  for (const key of KEY_ORDER) {
    const value = fields[key]
    if (value !== undefined) parts.push(`${key}:${value}`)
  }
  return parts.join('*')
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value
}

export function buildSpayd(input: SpaydInput): string | null {
  const iban = validateIban(input.iban)
  if (!iban) return null

  const fields: SpaydFields = { ACC: iban }

  if (input.amount != null) {
    if (!Number.isFinite(input.amount) || input.amount < 0 || input.amount > 999_999_999.99) return null
    const currency = (input.currency ?? 'CZK').toUpperCase()
    if (!/^[A-Z]{3}$/.test(currency)) return null
    fields.AM = input.amount.toFixed(2)
    fields.CC = currency
  }

  if (input.dueDate) {
    if (!isIsoDate(input.dueDate)) return null
    fields.DT = input.dueDate.replace(/-/g, '')
  }

  if (input.variableSymbol != null && input.variableSymbol !== '') {
    const vs = input.variableSymbol.replace(/\s/g, '')
    if (!/^\d{1,10}$/.test(vs)) return null
    fields['X-VS'] = vs
  }

  const message = input.message ? sanitizeSpaydValue(input.message, MSG_MAX) : ''
  if (message) fields.MSG = message

  const name = input.recipientName ? sanitizeSpaydValue(input.recipientName, RN_MAX) : ''
  if (name) fields.RN = name

  return formatSpayd(fields)
}
