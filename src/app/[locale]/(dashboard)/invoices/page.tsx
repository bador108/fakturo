'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { FileText, Plus, Search, Trash2 } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { useFormat } from '@/components/i18n/AppCountry'
import { StatusBadge } from '@/components/ui/badge'
import { ErrorState, ListSkeleton } from '@/components/ui/states'
import { useToast } from '@/components/Toast'
import { BulkDeleteDialog } from '@/components/invoices/BulkDeleteDialog'
import { isBulkDeletable, MAX_BULK_DELETE, type BulkDeleteResult } from '@/lib/invoices/bulk-delete'
import type { Invoice, InvoiceFilter } from '@/types'

type ExtendedFilter = InvoiceFilter | 'nabidka'

const FILTERS: ExtendedFilter[] = ['all', 'sent', 'paid', 'overdue', 'draft', 'nabidka']

export default function InvoicesPage() {
  const t = useTranslations('invoiceList')
  const { money, date } = useFormat()
  const filters = FILTERS.map(key => ({ key, label: t(`filters.${key}`) }))
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [filter, setFilter] = useState<ExtendedFilter>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const selectAllRef = useRef<HTMLInputElement>(null)
  const { showError, showSuccess } = useToast()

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
    if (f && FILTERS.includes(f)) setFilter(f)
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

  // Hromadně jde smazat jen to, co jde smazat i jednotlivě: koncepty a nabídky.
  const deletable = filtered.filter(isBulkDeletable)
  const selectable = deletable.length > 0
  const selectedIds = deletable.filter(inv => selected.has(inv.id)).map(inv => inv.id)
  const allSelected = selectable && selectedIds.length === deletable.length
  const someSelected = selectedIds.length > 0 && !allSelected

  useEffect(() => { setSelected(new Set()) }, [filter, search])
  useEffect(() => { if (selectAllRef.current) selectAllRef.current.indeterminate = someSelected }, [someSelected])

  function toggle(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(deletable.slice(0, MAX_BULK_DELETE).map(inv => inv.id)))
  }

  async function deleteSelected() {
    const ids = selectedIds.slice(0, MAX_BULK_DELETE)
    if (!ids.length || deleting) return
    setDeleting(true)
    try {
      const response = await fetch('/api/invoices/bulk-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) })
      const data = await response.json().catch(() => null) as (BulkDeleteResult & { error?: string }) | null
      if (!response.ok || !data || !Array.isArray(data.deleted)) {
        showError(data?.error || t('bulk.failed'))
        return
      }
      const gone = new Set(data.deleted)
      setInvoices(prev => prev.filter(inv => !gone.has(inv.id)))
      setSelected(new Set())
      const skipped = data.locked.length + data.notFound.length + data.failed.length
      if (data.deleted.length) showSuccess(t('bulk.deleted', { count: data.deleted.length }))
      if (skipped) showError(t('bulk.skipped', { count: skipped }))
      if (skipped) load()
    } catch {
      showError(t('bulk.failed'))
    } finally {
      setDeleting(false)
      setConfirmOpen(false)
    }
  }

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
        <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
        <Link
          href="/invoices/new"
          className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-brand-dark transition active:scale-[0.98] shadow-sm shadow-brand-soft"
        >
          <Plus className="h-4 w-4" />
          {t('new')}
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
              placeholder={t('search')}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-soft"
            />
          </div>
        </div>

        {/* Hromadný výběr: vybrat vše, počet vybraných a smazání */}
        {!loading && !failed && selectable && (
          <div data-testid="bulk-toolbar" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 px-2 py-1.5 md:px-4">
            <label className="flex h-11 cursor-pointer items-center gap-2 px-2 text-sm text-slate-600">
              <input ref={selectAllRef} type="checkbox" checked={allSelected} onChange={toggleAll} className="h-5 w-5 cursor-pointer rounded border-slate-300 accent-brand" />
              {selectedIds.length ? t('bulk.selected', { count: selectedIds.length }) : t('bulk.selectAll')}
            </label>
            {selectedIds.length > 0 ? (
              <div className="ml-auto flex items-center gap-2">
                <button type="button" onClick={() => setSelected(new Set())} className="h-11 rounded-xl px-3 text-sm font-medium text-slate-600 hover:bg-slate-50">{t('bulk.clear')}</button>
                <button type="button" onClick={() => setConfirmOpen(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700">
                  <Trash2 className="h-4 w-4" />{t('bulk.delete')}
                </button>
              </div>
            ) : (
              <p className="basis-full px-2 pb-1 text-xs leading-5 text-slate-500 sm:basis-auto sm:pb-0">{t('bulk.hint')}</p>
            )}
          </div>
        )}

        {/* List */}
        {loading ? (
          <ListSkeleton rows={6} />
        ) : failed ? (
          <ErrorState title={t('loadFailed')} onRetry={load} />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16">
            <FileText className="h-10 w-10 text-slate-200 mb-3" />
            <p className="text-sm text-slate-500">{t('empty')}</p>
            {filter !== 'all' && (
              <button onClick={() => setFilter('all')} className="mt-2 text-xs text-brand hover:underline">
                {t('showAll')}
              </button>
            )}
          </div>
        ) : (
          <>
          {/* Na desktopu tabulka se sloupci, na mobilu kompaktní řádky s údaji pod jménem. */}
          <div className={`hidden lg:grid lg:grid-cols-[minmax(0,1fr)_9rem_7rem_7rem_8.5rem_9rem] gap-4 ${selectable ? 'pl-14 pr-6' : 'px-6'} py-2.5 border-b border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-400`}>
            <span className="pl-12">{t('colClient')}</span>
            <span>{t('colNumber')}</span>
            <span>{t('colIssued')}</span>
            <span>{t('colDue')}</span>
            <span>{t('colStatus')}</span>
            <span className="text-right">{t('colAmount')}</span>
          </div>
          <div className="stagger divide-y divide-slate-50">
            {filtered.map(inv => (
              <div key={inv.id} className={`flex items-center ${selected.has(inv.id) && isBulkDeletable(inv) ? 'bg-red-50/40' : ''}`}>
              {selectable && (isBulkDeletable(inv) ? (
                <label className="flex h-14 w-12 shrink-0 cursor-pointer items-center justify-center self-stretch pl-2 md:pl-3">
                  <input
                    type="checkbox"
                    checked={selected.has(inv.id)}
                    onChange={() => toggle(inv.id)}
                    aria-label={t('bulk.selectInvoice', { number: inv.invoice_number || inv.client_name })}
                    className="h-5 w-5 cursor-pointer rounded border-slate-300 accent-brand"
                  />
                </label>
              ) : <span aria-hidden className="w-12 shrink-0" />)}
              <Link
                href={`/invoices/${inv.id}`}
                className={`flex min-w-0 flex-1 items-center gap-3 ${selectable ? 'pl-1 pr-4 md:pr-6' : 'px-4 md:px-6'} py-4 hover:bg-slate-50 transition group lg:grid lg:grid-cols-[minmax(0,1fr)_9rem_7rem_7rem_8.5rem_9rem] lg:gap-4 lg:py-3`}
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
                      #{inv.invoice_number} · {date(inv.issue_date)} · {date(inv.due_date)}
                    </p>
                  </div>
                </div>
                <span className="hidden lg:block truncate text-sm tabular-nums text-slate-600">{inv.invoice_number}</span>
                <span className="hidden lg:block text-sm tabular-nums text-slate-500">{date(inv.issue_date)}</span>
                <span className={`hidden lg:block text-sm tabular-nums ${inv.status === 'sent' && inv.due_date < today ? 'text-red-600' : 'text-slate-500'}`}>{date(inv.due_date)}</span>
                {/* Na mobilu částka nad stavem (víc místa pro jméno), na desktopu dva sloupce tabulky. */}
                <div className="flex shrink-0 flex-col items-end gap-1 lg:contents">
                  <span className="lg:order-none"><StatusBadge status={inv.status} dueDate={inv.due_date} /></span>
                  <span className="order-first font-semibold text-slate-800 text-sm text-right tabular-nums lg:order-none">
                    {money(inv.total, inv.currency)}
                  </span>
                </div>
              </Link>
              </div>
            ))}
          </div>
          </>
        )}
      </div>
      <BulkDeleteDialog
        open={confirmOpen}
        busy={deleting}
        title={t('bulk.confirmTitle', { count: selectedIds.length })}
        body={t('bulk.confirmBody')}
        cancelLabel={t('bulk.cancel')}
        confirmLabel={t('bulk.confirm')}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => { void deleteSelected() }}
      />
    </div>
  )
}
