'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { FileText, Plus, Search } from 'lucide-react'
import { StatusBadge } from '@/components/ui/badge'
import { ErrorState, ListSkeleton } from '@/components/ui/states'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Invoice, InvoiceFilter } from '@/types'

type ExtendedFilter = InvoiceFilter | 'nabidka'

const filters: { key: ExtendedFilter; label: string }[] = [
  { key: 'all', label: 'Vše' },
  { key: 'sent', label: 'Odesláno' },
  { key: 'paid', label: 'Zaplaceno' },
  { key: 'overdue', label: 'Po splatnosti' },
  { key: 'draft', label: 'Koncepty' },
  { key: 'nabidka', label: 'Nabídky' },
]

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<ExtendedFilter>('all')
  const [search, setSearch] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setFailed(false)
    fetch('/api/invoices')
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => setInvoices(Array.isArray(d) ? d : []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    // Read filter from URL
    const params = new URLSearchParams(window.location.search)
    const f = params.get('filter') as ExtendedFilter | null
    if (f && filters.some(x => x.key === f)) setFilter(f)
    load()
  }, [load])

  const today = new Date().toISOString().slice(0, 10)

  const filtered = invoices.filter(inv => {
    const matchSearch = !search ||
      inv.client_name.toLowerCase().includes(search.toLowerCase()) ||
      inv.invoice_number.toLowerCase().includes(search.toLowerCase())

    if (!matchSearch) return false

    if (filter === 'overdue') return inv.status === 'sent' && inv.due_date < today && inv.invoice_type !== 'nabidka'
    if (filter === 'sent') return inv.status === 'sent' && inv.due_date >= today && inv.invoice_type !== 'nabidka'
    if (filter === 'paid') return inv.status === 'paid'
    if (filter === 'draft') return inv.status === 'draft' && inv.invoice_type !== 'nabidka'
    if (filter === 'nabidka') return inv.invoice_type === 'nabidka'
    return true
  })

  const counts: Record<ExtendedFilter, number> = {
    all: invoices.length,
    sent: invoices.filter(i => i.status === 'sent' && i.due_date >= today && i.invoice_type !== 'nabidka').length,
    paid: invoices.filter(i => i.status === 'paid').length,
    overdue: invoices.filter(i => i.status === 'sent' && i.due_date < today && i.invoice_type !== 'nabidka').length,
    draft: invoices.filter(i => i.status === 'draft' && i.invoice_type !== 'nabidka').length,
    nabidka: invoices.filter(i => i.invoice_type === 'nabidka').length,
  }

  return (
    <div className="space-y-6 max-w-page">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Faktury</h1>
        <Link
          href="/invoices/new"
          className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-brand-dark transition active:scale-[0.98] shadow-sm shadow-brand-soft"
        >
          <Plus className="h-4 w-4" />
          Nová faktura
        </Link>
      </div>

      {/* Filters + search */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-1 px-4 pt-4 pb-0 border-b border-slate-100 overflow-x-auto">
          {filters.map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-t-lg border-b-2 transition whitespace-nowrap ${
                filter === f.key
                  ? 'border-brand text-brand'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {f.label}
              {counts[f.key] > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                  filter === f.key ? 'bg-brand-soft text-brand' : 'bg-slate-100 text-slate-400'
                }`}>
                  {counts[f.key]}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-slate-50">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Hledat klienta nebo číslo faktury…"
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
          </div>
        </div>

        {/* List */}
        {loading ? (
          <ListSkeleton rows={6} />
        ) : failed ? (
          <ErrorState title="Faktury se nepodařilo načíst" onRetry={load} />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16">
            <FileText className="h-10 w-10 text-slate-200 mb-3" />
            <p className="text-sm text-slate-500">Žádné faktury</p>
            {filter !== 'all' && (
              <button onClick={() => setFilter('all')} className="mt-2 text-xs text-brand hover:underline">
                Zobrazit vše
              </button>
            )}
          </div>
        ) : (
          <>
          {/* Na desktopu tabulka se sloupci, na mobilu kompaktní řádky s údaji pod jménem. */}
          <div className={`hidden lg:grid lg:grid-cols-[minmax(0,1fr)_9rem_7rem_7rem_8.5rem_9rem] gap-4 px-6 py-2.5 border-b border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-400`}>
            <span className="pl-12">Odběratel</span>
            <span>Číslo</span>
            <span>Vystaveno</span>
            <span>Splatnost</span>
            <span>Stav</span>
            <span className="text-right">Částka</span>
          </div>
          <div className="stagger divide-y divide-slate-50">
            {filtered.map(inv => (
              <Link
                key={inv.id}
                href={`/invoices/${inv.id}`}
                className={`flex items-center gap-3 px-4 md:px-6 py-4 hover:bg-slate-50 transition group lg:grid lg:grid-cols-[minmax(0,1fr)_9rem_7rem_7rem_8.5rem_9rem] lg:gap-4 lg:py-3`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="h-9 w-9 bg-brand-soft rounded-xl flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4 text-slate-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 text-sm group-hover:text-brand transition truncate">
                      {inv.client_name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate lg:hidden">
                      #{inv.invoice_number} · {formatDate(inv.issue_date)} · {formatDate(inv.due_date)}
                    </p>
                  </div>
                </div>
                <span className="hidden lg:block truncate text-sm tabular-nums text-slate-600">{inv.invoice_number}</span>
                <span className="hidden lg:block text-sm tabular-nums text-slate-500">{formatDate(inv.issue_date)}</span>
                <span className={`hidden lg:block text-sm tabular-nums ${inv.status === 'sent' && inv.due_date < today ? 'text-red-600' : 'text-slate-500'}`}>{formatDate(inv.due_date)}</span>
                {/* Na mobilu částka nad stavem (víc místa pro jméno), na desktopu dva sloupce tabulky. */}
                <div className="flex shrink-0 flex-col items-end gap-1 lg:contents">
                  <span className="lg:order-none"><StatusBadge status={inv.status} dueDate={inv.due_date} /></span>
                  <span className="order-first font-semibold text-slate-800 text-sm text-right tabular-nums lg:order-none">
                    {formatCurrency(inv.total, inv.currency)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
          </>
        )}
      </div>
    </div>
  )
}
