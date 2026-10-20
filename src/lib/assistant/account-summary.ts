import type { ModelAction } from './types'
import { TaskError } from './task-server'

type Period = NonNullable<ModelAction['period']>
export const FINANCIAL_SUMMARY_LIMIT = 1000
export interface FinancialWindow { period: Period; start: string | null; end: string; endExclusive: string }
interface QueryResult { data: Record<string, unknown>[] | null; count: number | null; error: unknown }
interface AmountGroup { amount: number; count: number }
interface ExpenseGroup extends AmountGroup { categories: Record<string, AmountGroup> }
interface TaxGroup { income_paid: number; income_unpaid: number; paid_count: number; unpaid_count: number; expenses: number; expense_count: number }

export function financialWindow(period: Period, now: Date): FinancialWindow {
  if (!['this_month', 'last_month', 'this_year', 'all'].includes(period)) throw new TaskError('INVALID_TASK')
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague' }).format(now)
  const [year, month, day] = today.split('-').map(Number)
  const iso = (value: number) => new Date(value).toISOString().slice(0, 10)
  if (period === 'last_month') return {
    period,
    start: iso(Date.UTC(year, month - 2, 1)),
    end: iso(Date.UTC(year, month - 1, 0)),
    endExclusive: `${today.slice(0, 7)}-01`,
  }
  return {
    period,
    start: period === 'all' ? null : period === 'this_year' ? `${year}-01-01` : `${today.slice(0, 7)}-01`,
    end: today,
    endExclusive: iso(Date.UTC(year, month - 1, day + 1)),
  }
}

function rows(result: QueryResult) {
  if (result.error || !Array.isArray(result.data)) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  if (result.count !== null && (!Number.isInteger(result.count) || result.count < result.data.length)) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  return result.data
}
function currency(row: Record<string, unknown>): string {
  if (typeof row.currency !== 'string' || !/^[A-Z]{3}$/.test(row.currency)) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  return row.currency
}
function amount(value: unknown): number {
  if ((typeof value !== 'number' && typeof value !== 'string') || (typeof value === 'string' && !value.trim())) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  return parsed
}
function round(value: number): number {
  const rounded = Math.round(value * 100) / 100
  if (!Number.isFinite(rounded)) throw new TaskError('DATABASE_UNAVAILABLE', 503)
  return rounded
}
function coverage(result: QueryResult) {
  return { count: result.count, included: result.data!.length, truncated: result.count === null || result.count > result.data!.length, limit: FINANCIAL_SUMMARY_LIMIT }
}

export function summarizeExpenses(result: QueryResult, window: FinancialWindow) {
  const totals: Record<string, ExpenseGroup> = Object.create(null)
  for (const row of rows(result)) {
    const code = currency(row), value = amount(row.amount)
    const category = typeof row.category === 'string' && row.category ? row.category : 'unclassified'
    const group = totals[code] ??= { amount: 0, count: 0, categories: Object.create(null) }
    const categoryGroup = group.categories[category] ??= { amount: 0, count: 0 }
    group.amount += value; group.count++
    categoryGroup.amount += value; categoryGroup.count++
  }
  for (const group of Object.values(totals)) {
    group.amount = round(group.amount)
    for (const category of Object.values(group.categories)) category.amount = round(category.amount)
  }
  const { period, start, end } = window
  return {
    area: 'expense_summary' as const, period, start, end, date_basis: 'expense_date', ...coverage(result), totals,
    note: 'Server-calculated recorded expense amounts, grouped separately by currency and stored category. No currency conversion, tax deductibility or VAT deduction is established. Date means the recorded expense date. Future-dated records are excluded. If truncated=true, amounts cover only the returned included records, at most 1000; explicitly state that they are partial.',
  }
}

export function summarizeTaxInputs(invoices: QueryResult, expenses: QueryResult, window: FinancialWindow) {
  const invoiceRows = rows(invoices), expenseRows = rows(expenses)
  const totals: Record<string, TaxGroup> = Object.create(null)
  const groupFor = (row: Record<string, unknown>) => totals[currency(row)] ??= { income_paid: 0, income_unpaid: 0, paid_count: 0, unpaid_count: 0, expenses: 0, expense_count: 0 }
  for (const row of invoiceRows) {
    if (!['paid', 'sent', 'overdue'].includes(String(row.status)) || !['faktura', 'opravny'].includes(String(row.invoice_type))) throw new TaskError('DATABASE_UNAVAILABLE', 503)
    const group = groupFor(row), value = amount(row.subtotal)
    if (row.status === 'paid') { group.income_paid += value; group.paid_count++ }
    else { group.income_unpaid += value; group.unpaid_count++ }
  }
  for (const row of expenseRows) {
    const group = groupFor(row)
    group.expenses += amount(row.amount); group.expense_count++
  }
  for (const group of Object.values(totals)) for (const key of ['income_paid', 'income_unpaid', 'expenses'] as const) group[key] = round(group[key])
  const invoiceCoverage = coverage(invoices), expenseCoverage = coverage(expenses)
  const { period, start, end } = window
  return {
    area: 'tax_inputs' as const, period, start, end, date_basis: { invoices: 'issue_date', expenses: 'date' },
    invoices: invoiceCoverage, expenses: expenseCoverage, truncated: invoiceCoverage.truncated || expenseCoverage.truncated, totals,
    note: 'Read-only inputs for the existing tax estimate, not a tax return, taxable profit, tax liability, VAT deduction or tax-payer status. Invoice amounts are subtotals of faktura/opravny documents only, grouped by current paid versus unpaid (sent/overdue) status and original currency. Negative corrections remain negative. Drafts, cancelled documents, quotes, deposits and DDPP are excluded. Periods use invoice issue dates and recorded expense dates, not actual payment dates; this is not a cash-flow report. Expenses are stored amounts, not verified tax-deductible amounts or a known VAT-exclusive base. No conversion or personal tax assumptions are applied. Future dates are excluded. If either source is truncated, its amounts cover only the returned included records, at most 1000; explicitly state that they are partial. Open /dane to review country, VAT status and other inputs before any estimate.',
  }
}
