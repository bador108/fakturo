import { COUNTRY_CODES, LOCALES } from '@/lib/countries'
import { isInvoiceLogoUrl } from '@/lib/logoSources'

type Rule = (value: unknown) => boolean
type Rules = Record<string, Rule>
type InputResult = { data: Record<string, unknown> } | { error: 'invalidData' }

const text = (max: number, required = false): Rule => value =>
  (!required && value === null) || (typeof value === 'string' && value.length <= max && (!required || !!value.trim()))
const oneOf = (values: readonly string[]): Rule => value => typeof value === 'string' && values.includes(value)
const bool: Rule = value => typeof value === 'boolean'
const number = (min: number, max: number): Rule => value => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const email: Rule = value => value === '' || value === null || (typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
const country = oneOf(COUNTRY_CODES)
const date: Rule = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
const logo: Rule = value => value === '' || value === null || isInvoiceLogoUrl(value)

const client: Rules = {
  name: text(300, true), address: text(500), city: text(200), zip: text(30), country,
  ico: text(100), dic: text(100), email, phone: text(100), notes: text(10_000),
}
const profile: Rules = {
  name: text(300, true), address: text(500), city: text(200), zip: text(30), country,
  ico: text(100), dic: text(100), email, phone: text(100),
  bank_account: text(100), iban: text(100), is_default: bool,
  accent_color: value => value === '' || value === null || (typeof value === 'string' && /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i.test(value)),
  logo_url: logo, business_registry: text(1000), web: text(500),
}

const itemRules: Rules = {
  description: text(2000, true), quantity: number(0, 1_000_000), unit: text(30),
  unit_price: number(0, 1_000_000_000), vat_rate: number(0, 100),
}
const recurring: Rules = {
  name: text(300, true), recurrence: oneOf(['weekly', 'monthly', 'quarterly', 'yearly']),
  next_date: date, is_active: bool, currency: oneOf(['CZK', 'EUR', 'USD', 'GBP', 'PLN']),
  vat_rate: number(0, 100), due_days: value => number(0, 365)(value) && Number.isInteger(value),
  notes: text(10_000), language: value => value === null || value === '' || oneOf(LOCALES)(value),
  items: value => Array.isArray(value) && value.length > 0 && value.length <= 100 && value.every(item => !('error' in parseInput(item, itemRules, ['description', 'quantity', 'unit_price']))),
}
for (const prefix of ['sender', 'client']) {
  Object.assign(recurring, {
    [`${prefix}_name`]: text(300, true), [`${prefix}_address`]: text(500),
    [`${prefix}_city`]: text(200), [`${prefix}_zip`]: text(30), [`${prefix}_country`]: country,
    [`${prefix}_ico`]: text(100), [`${prefix}_dic`]: text(100), [`${prefix}_email`]: email,
  })
}
Object.assign(recurring, { sender_bank: text(100), sender_iban: text(100), sender_phone: text(100) })

function parseInput(body: unknown, rules: Rules, required: string[] = []): InputResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'invalidData' }
  const input = body as Record<string, unknown>
  const entries = Object.entries(input)
  // Reject unknown/server-owned fields rather than forwarding them to a service-role
  // mutation. A WHERE user_id check alone cannot prevent changing the row's owner.
  if (!entries.length || entries.some(([key, value]) => !Object.hasOwn(rules, key) || !rules[key](value))) return { error: 'invalidData' }
  if (required.some(key => !Object.hasOwn(input, key))) return { error: 'invalidData' }
  return { data: Object.fromEntries(entries) }
}

export function parseClientInput(body: unknown, create = false): InputResult {
  return parseInput(body, client, create ? ['name'] : [])
}

export function parseSenderProfileInput(body: unknown, create = false): InputResult {
  return parseInput(body, profile, create ? ['name'] : [])
}

export function parseRecurringInput(body: unknown, create = false): InputResult {
  return parseInput(body, recurring, create ? ['name', 'recurrence', 'next_date', 'sender_name', 'client_name', 'items'] : [])
}
