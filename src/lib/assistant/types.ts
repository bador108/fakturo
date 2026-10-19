export const ASSISTANT_LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'] as const
export type AssistantLocale = typeof ASSISTANT_LOCALES[number]
export type AssistantCurrency = 'CZK' | 'EUR' | 'USD' | 'GBP' | 'PLN'
export interface AssistantMessage { role: 'user' | 'assistant'; content: string }
export interface Citation { title: string; url: string }
export interface InvoiceDraft {
  client_id?: string
  client_name: string
  client_ico?: string
  client_dic?: string
  client_address?: string
  client_city?: string
  client_zip?: string
  client_email?: string
  client_country?: string
  currency: AssistantCurrency
  vat_payer: boolean | null
  items: { description: string; quantity: number; unit: string; unit_price: number; vat_rate: number | null }[]
}
export interface AssistantReply {
  answer: string
  source: 'knowledge' | 'gemini' | 'nvidia'
  citations: Citation[]
  actions?: Citation[]
  draft?: InvoiceDraft
  confirmation?: TaskConfirmation
  draftInAccount?: boolean
  draftScope?: string
}
export type ModelAction = {
  kind: 'answer' | 'prepare_invoice' | 'search_web' | 'lookup_company' | 'find_customer' | 'list_invoices' | 'read_account' | 'propose_action' | 'navigate'
  answer: string
  query?: string
  ico?: string
  status?: 'all' | 'unpaid' | 'overdue' | 'paid'
  draft?: InvoiceDraft
  area?: AppArea
  page?: AppPage
  id?: string
  period?: 'this_month' | 'last_month' | 'this_year' | 'all'
  offset?: number
  task?: AppTask
}
import type { AppArea, AppPage, AppTask, TaskConfirmation } from './tasks'
