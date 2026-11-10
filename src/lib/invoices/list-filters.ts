// Filtry seznamu faktur: stav, období (podle data vystavení) a hledání. Čisté funkce, ať jdou testovat.
export type StatusFilter = 'all' | 'draft' | 'sent' | 'overdue' | 'paid' | 'nabidka'
export type PeriodFilter = 'month' | 'lastMonth' | 'year' | 'lastYear' | 'all'

// Pořadí tlačítek na obrazovce
export const STATUS_FILTERS: StatusFilter[] = ['all', 'draft', 'sent', 'overdue', 'paid', 'nabidka']
export const PERIOD_FILTERS: PeriodFilter[] = ['year', 'month', 'lastMonth', 'lastYear', 'all']
export const DEFAULT_PERIOD: PeriodFilter = 'year'

export interface ListInvoice {
  status: string
  invoice_type: string
  issue_date: string
  due_date: string
  client_name: string
  invoice_number: string
  total: number | string
  currency: string
}

const isQuote = (inv: ListInvoice) => inv.invoice_type === 'nabidka'

export function isOverdue(inv: ListInvoice, today: string): boolean {
  return inv.status === 'sent' && inv.due_date < today && !isQuote(inv)
}

export function matchesStatus(inv: ListInvoice, filter: StatusFilter, today: string): boolean {
  switch (filter) {
    case 'overdue': return isOverdue(inv, today)
    case 'sent': return inv.status === 'sent' && inv.due_date >= today && !isQuote(inv)
    case 'paid': return inv.status === 'paid'
    case 'draft': return inv.status === 'draft' && !isQuote(inv)
    case 'nabidka': return isQuote(inv)
    default: return true
  }
}

/** today = 'YYYY-MM-DD'; období se počítá podle data vystavení */
export function matchesPeriod(inv: ListInvoice, period: PeriodFilter, today: string): boolean {
  if (period === 'all') return true
  const issued = inv.issue_date ?? ''
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7))
  if (period === 'year') return issued.startsWith(`${year}-`)
  if (period === 'lastYear') return issued.startsWith(`${year - 1}-`)
  if (period === 'month') return issued.startsWith(today.slice(0, 7))
  const previous = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`
  return issued.startsWith(previous)
}

export function matchesSearch(inv: ListInvoice, search: string): boolean {
  const q = search.trim().toLowerCase()
  return !q || inv.client_name.toLowerCase().includes(q) || inv.invoice_number.toLowerCase().includes(q)
}

export function parseStatusFilter(value: string | null): StatusFilter | null {
  return value && (STATUS_FILTERS as string[]).includes(value) ? value as StatusFilter : null
}

export function parsePeriodFilter(value: string | null): PeriodFilter | null {
  return value && (PERIOD_FILTERS as string[]).includes(value) ? value as PeriodFilter : null
}

/**
 * Výchozí období je „Letos“. Odkaz s ?filter= (např. „Zobrazit“ u upozornění po splatnosti)
 * ukáže celé období, aby seznam seděl s počtem v upozornění.
 */
export function initialPeriod(params: URLSearchParams): PeriodFilter {
  return parsePeriodFilter(params.get('period')) ?? (parseStatusFilter(params.get('filter')) ? 'all' : DEFAULT_PERIOD)
}

export function countByStatus(invoices: ListInvoice[], today: string): Record<StatusFilter, number> {
  const counts = Object.fromEntries(STATUS_FILTERS.map(f => [f, 0])) as Record<StatusFilter, number>
  for (const inv of invoices) for (const f of STATUS_FILTERS) if (matchesStatus(inv, f, today)) counts[f]++
  return counts
}

/** Součet po splatnosti po měnách (Kč a eura se nesčítají dohromady). */
export function overdueTotals(invoices: ListInvoice[], today: string): { currency: string; total: number }[] {
  const sums = new Map<string, number>()
  for (const inv of invoices) {
    if (!isOverdue(inv, today)) continue
    const currency = inv.currency || 'CZK'
    sums.set(currency, (sums.get(currency) ?? 0) + Number(inv.total))
  }
  return [...sums].map(([currency, total]) => ({ currency, total: Math.round(total * 100) / 100 }))
}
