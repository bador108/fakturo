import type { AssistantLocale, AssistantMessage, InvoiceDraft } from './types'
import type { AppTask } from './tasks'
import { validRecordId } from './tasks'
import { normalize } from './knowledge'
import { progressQuestion, type ProgressField } from './progress-copy'

const object = (value: unknown): Record<string, unknown> | null => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
const absent = (value: unknown) => value === undefined || value === null || (typeof value === 'string' && !value.trim())
const text = (value: unknown, max = 500) => absent(value) || (typeof value === 'string' && value.length <= max && !/[\u0000-\u001f]/.test(value))
const numeric = (value: unknown, min: number, max: number) => absent(value) || (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max)
const date = (value: unknown) => absent(value) || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(`${value}T00:00:00Z`).getTime()) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value)

// Incomplete tool output is a question, never a partially authorized mutation.
export function incompleteInvoiceQuestion(value: unknown, locale: AssistantLocale, includeTax = false): string | null {
  const draft = object(value)
  const allowed = ['client_id', 'client_name', 'client_ico', 'client_dic', 'client_address', 'client_city', 'client_zip', 'client_email', 'client_country', 'currency', 'vat_payer', 'items']
  if (!draft || Object.keys(draft).some(key => !allowed.includes(key))) return null
  if (Object.entries(draft).some(([key, value]) => !['items', 'vat_payer'].includes(key) && !text(value))) return null
  if (!absent(draft.client_id) && !validRecordId(draft.client_id)) return null
  if (!absent(draft.currency) && !['CZK', 'EUR', 'USD', 'GBP', 'PLN'].includes(String(draft.currency))) return null
  if (!absent(draft.vat_payer) && typeof draft.vat_payer !== 'boolean') return null
  if (!absent(draft.items) && (!Array.isArray(draft.items) || draft.items.length > 20)) return null
  const items = (absent(draft.items) ? [] : draft.items) as unknown[]
  for (const entry of items) {
    const item = object(entry)
    if (!item || Object.keys(item).some(key => !['description', 'quantity', 'unit', 'unit_price', 'vat_rate'].includes(key)) || !text(item.description) || !text(item.unit, 20) || !numeric(item.quantity, Number.MIN_VALUE, 1e7) || !numeric(item.unit_price, 0, 1e12) || !numeric(item.vat_rate, 0, 30)) return null
  }
  let field: ProgressField | undefined
  if (absent(draft.client_name)) field = 'invoice_recipient'
  else if (!items.length || items.some(item => absent((item as Record<string, unknown>).description))) field = 'invoice_description'
  else if (items.some(item => absent((item as Record<string, unknown>).quantity))) field = 'invoice_quantity'
  else if (items.some(item => absent((item as Record<string, unknown>).unit_price))) field = 'invoice_amount'
  else if (absent(draft.currency)) field = 'invoice_currency'
  else if (includeTax && absent(draft.vat_payer)) field = 'invoice_tax_status'
  else if (includeTax && draft.vat_payer === true && items.some(item => absent((item as Record<string, unknown>).vat_rate))) field = 'invoice_tax_rates'
  return field ? progressQuestion(locale, field) : null
}

export function incompleteTaskQuestion(value: unknown, locale: AssistantLocale): string | null {
  const task = object(value), payload = object(task?.payload ?? {})
  if (!task || !payload) return null
  if (task.operation === 'create_invoice_draft') return incompleteInvoiceQuestion(payload, locale, true)
  if (task.operation !== 'create_expense' || Object.keys(payload).some(key => !['vendor', 'description', 'amount', 'currency', 'date', 'category', 'vat_claimable'].includes(key))) return null
  if (!text(payload.vendor, 300) || !text(payload.description, 300) || !numeric(payload.amount, 0, 1e10) || !date(payload.date)) return null
  if (!absent(payload.currency) && !['CZK', 'EUR', 'USD'].includes(String(payload.currency))) return null
  if (!absent(payload.category) && !['kancelar', 'cestovne', 'software', 'hardware', 'marketing', 'ostatni'].includes(String(payload.category))) return null
  if (payload.vat_claimable !== undefined && typeof payload.vat_claimable !== 'boolean') return null
  const field: ProgressField | null = absent(payload.vendor) ? 'expense_vendor' : absent(payload.amount) ? 'expense_amount' : absent(payload.currency) ? 'expense_currency' : absent(payload.date) ? 'expense_date' : null
  return field ? progressQuestion(locale, field) : null
}

export function invoiceTaxQuestion(draft: InvoiceDraft, messages: AssistantMessage[], locale: AssistantLocale): string | null {
  const user = normalize(messages.filter(message => message.role === 'user').map(message => message.content).join('\n'))
  const statement = /\b(nejsem|jsem|nejsme|jsme|som|nie som|sme|nie sme)\b.{0,25}\b(platce|platci|platitel|platitelia)\b|\b(neplatce|neplatitel)\b|\b(i am|i m|we are)\b.{0,25}\b(vat registered|registered for vat|vat payer)\b|\bich bin\b.{0,25}\b(umsatzsteuerpflichtig|kleinunternehmer)\b|\bje suis\b.{0,25}\b(assujetti|assujettie)\b|\b(soy|somos)\b.{0,25}\b(iva|sujeto|sujetos)\b|\b(sono|siamo)\b.{0,25}\b(soggetto|soggetti|iva)\b|\bjestem\b.{0,25}\b(podatnikiem|vat)\b|\bik ben\b.{0,25}\bbtw\b|\b(sou|somos)\b.{0,25}\b(iva|sujeito|sujeitos)\b/.test(user)
  const statusQuestion = Object.keys({ cs: 1, en: 1, de: 1, fr: 1, es: 1, it: 1, pl: 1, nl: 1, pt: 1, sk: 1 }).map(language => progressQuestion(language as AssistantLocale, 'invoice_tax_status'))
  const askedStatus = (content: string) => {
    if (statusQuestion.some(question => content.includes(question))) return true
    const question = normalize(content)
    return content.includes('?') && /\b(dph|vat|tva|iva|btw|mwst)\b|\bumsatzsteuer\w*/.test(question) && /\b(platc\w*|platit\w*|(?:ge)?regist\w*|payer\w*|assujett\w*|redevable\w*|soumis\w*|sujet\w*|sujeit\w*|soggett\w*|partita|podatnik\w*|plicht\w*|umsatzsteuerpflicht\w*)\b/.test(question)
  }
  const answeredStatus = messages.some((message, index) => message.role === 'assistant' && askedStatus(message.content) && messages[index + 1]?.role === 'user' && /^(ano|ne|jo|yes|no|ja|nein|oui|non|si|tak|nie|sim|nao|nee|hej|nie som|nejsem)\b/.test(normalize(messages[index + 1].content)))
  if (draft.vat_payer === null || (!statement && !answeredStatus)) return progressQuestion(locale, 'invoice_tax_status')
  if (!draft.vat_payer) return null
  if (draft.items.some(item => item.vat_rate === null)) return progressQuestion(locale, 'invoice_tax_rates')
  const basis = /\b(s dph|bez dph|vcetne dph|vc dph|including vat|includes vat|inclusive of vat|incl vat|excluding vat|exclusive of vat|excl vat|before vat|after vat|net|gross|netto|brutto|inklusive umsatzsteuer|exklusive umsatzsteuer|inkl mwst|inklusive mwst|exkl mwst|exklusive mwst|ttc|ht|hors taxes|iva incluido|iva excluido|con iva|sin iva|iva inclusa|iva esclusa|inclusief btw|exclusief btw|com iva|sem iva)\b/.test(user)
  return basis ? null : progressQuestion(locale, 'invoice_price_basis')
}

// These checks prevent the common silent defaults: today's date and the UI currency.
// The user may provide a full date or an explicit relative calendar reference.
export function expenseHistoryQuestion(task: AppTask, messages: AssistantMessage[], locale: AssistantLocale): string | null {
  if (task.operation !== 'create_expense') return null
  const user = messages.filter(message => message.role === 'user').map(message => message.content).join('\n')
  const normalized = normalize(user)
  const skipDescription = /\b(bez popisu|nechci popis|without description|skip description|ohne beschreibung|sans description|sin descripcion|senza descrizione|bez opisu|zonder omschrijving|sem descricao)\b/.test(normalized)
  if (absent(task.payload.description) && !skipDescription) return progressQuestion(locale, 'expense_description')
  const currencies: Record<string, RegExp> = { CZK: /\b(czk|kc|korun\w*|koron\w*)\b/, EUR: /\b(eur|euro\w*)\b/, USD: /\b(usd|dollar\w*|dolar\w*)\b/ }
  const currency = String(task.payload.currency)
  if (!(currencies[currency]?.test(normalized) || (currency === 'EUR' && user.includes('€')) || (currency === 'USD' && /US\s*\$/i.test(user)))) return progressQuestion(locale, 'expense_currency')
  const fullDate = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[./]\d{1,2}[./]\d{4}\b/.test(user)
  const relative = /\b(dnes|dneska|vcera|predevcirem|today|yesterday|heute|gestern|vorgestern|aujourd hui|hier|avant hier|hoy|ayer|anteayer|oggi|ieri|l altro ieri|dzis|dzisiaj|wczoraj|przedwczoraj|vandaag|gisteren|eergisteren|hoje|ontem|anteontem|predvcerom)\b/.test(normalized)
  const calendar = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|pondeli|utery|streda|ctvrtek|patek|sobota|nedele|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lunes|martes|miercoles|jueves|viernes|sabado|domingo|lunedi|martedi|mercoledi|giovedi|venerdi|sabato|domenica|poniedzialek|wtorek|sroda|czwartek|piatek|niedziela|maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|segunda feira|terca feira|quarta feira|quinta feira|sexta feira|pondelok|utorok|stvrtok|piatok|nedela)\b/.test(normalized.replace(/ł/g, 'l'))
  if (!fullDate && !relative && !calendar) return progressQuestion(locale, 'expense_date')
  return null
}
