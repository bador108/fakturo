'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Check, FileText, X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { isValidCzIco, type PdfInvoiceFields } from '@/lib/import/pdf-invoice'
import {
  PDF_CURRENCIES, formFromFields, missingFields, payloadFromForm, emptyPdfForm,
  type PdfForm, type PdfFormKey,
} from '@/lib/import/pdf-form'
import type { ClientMatch } from '@/lib/import/pdf-server'
import { StatusChoice } from './StatusChoice'
import type { ImportResult } from '@/lib/import/types'

type RowState = 'reading' | 'ready' | 'saving' | 'saved' | 'duplicate' | 'failed' | 'unreadable'

interface Row {
  id: string
  file: File
  state: RowState
  message?: string
  hasText: boolean
  form: PdfForm
  // Hodnoty tak, jak je přečetl parser; podle nich se pozná, co uživatel přepsal
  original: PdfForm
  recognized: PdfFormKey[]
  url: string
  duplicate: 'same' | 'number' | null
  clientMatch: ClientMatch | null
  createClient: boolean
  clientCreated: boolean
}

interface ReadResponse {
  hasText: boolean
  fields: PdfInvoiceFields
  duplicate: 'same' | 'number' | null
  clientMatch: ClientMatch | null
  error?: string
}

const inputClass = 'mt-1 block w-full rounded-lg border bg-white px-2.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand sm:py-2'

// Náhled faktur z nahraných PDF: údaje se předvyplní z textu v PDF, uživatel je potvrdí nebo opraví a teprve potom se uloží.
export function PdfImportCard({ files }: { files: File[] }) {
  const t = useTranslations('importPage')
  const locale = useLocale()
  const group = useId()
  const [rows, setRows] = useState<Row[]>(() => files.map((file, i) => ({
    id: `${i}-${file.name}`, file, state: 'reading', hasText: true, form: emptyPdfForm(), original: emptyPdfForm(), recognized: [], url: URL.createObjectURL(file),
    duplicate: null, clientMatch: null, createClient: false, clientCreated: false,
  })))
  const [status, setStatus] = useState<'paid' | 'sent'>('paid')
  // Řádek, který je v pořádku, je sbalený do jednoho řádku; k otevření stačí „Upravit“. Rozbalené jsou ty, které chtějí pozornost.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState<{ done: number; total: number } | null>(null)
  const [totals, setTotals] = useState({ invoices: 0, clients: 0, limited: 0 })
  const started = useRef(false)
  const rowsRef = useRef(rows)
  rowsRef.current = rows
  const checkTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const formatNumber = (n: number) => n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })
  const patch = (id: string, change: Partial<Row> | ((r: Row) => Partial<Row>)) =>
    setRows(rs => rs.map(r => (r.id === id ? { ...r, ...(typeof change === 'function' ? change(r) : change) } : r)))

  // Čtení PDF po jednom (limit těla požadavku na serveru), dva soubory zároveň.
  useEffect(() => {
    if (started.current) return
    started.current = true
    const queue = [...rows]
    async function worker() {
      for (let row = queue.shift(); row; row = queue.shift()) {
        const current = row
        try {
          const fd = new FormData()
          fd.append('file', current.file)
          const res = await fetch('/api/import/pdf', { method: 'POST', body: fd })
          const data = await res.json().catch(() => null) as ReadResponse | null
          if (!res.ok || !data) {
            patch(current.id, { state: 'unreadable', message: data?.error ?? t('failed') })
            continue
          }
          const { form, recognized } = formFromFields(data.fields, formatNumber)
          patch(current.id, { state: 'ready', hasText: data.hasText, form, original: form, recognized, duplicate: data.duplicate, clientMatch: data.clientMatch })
        } catch {
          patch(current.id, { state: 'unreadable', message: t('failed') })
        }
      }
    }
    void Promise.all([worker(), worker()])
    const timers = checkTimers.current
    return () => {
      Object.values(timers).forEach(clearTimeout)
      rowsRef.current.forEach(r => URL.revokeObjectURL(r.url))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function edit(id: string, key: PdfFormKey, value: string) {
    patch(id, r => ({ form: { ...r.form, [key]: value } }))
    // Řádek, který uživatel upravuje, se nesbalí, ani když se doplněním poslední chybějící hodnoty stane úplným.
    setExpanded(e => ({ ...e, [id]: true }))
    if (key !== 'invoice_number' && key !== 'client_ico') return
    // Po úpravě čísla nebo IČO se znovu ověří duplicita a shoda s adresářem.
    clearTimeout(checkTimers.current[id])
    checkTimers.current[id] = setTimeout(async () => {
      const current = rowsRef.current.find(r => r.id === id)?.form
      if (!current) return
      try {
        const res = await fetch('/api/import/pdf/check', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoice_number: current.invoice_number, client_ico: current.client_ico }),
        })
        if (res.ok) {
          const data = await res.json() as Pick<ReadResponse, 'duplicate' | 'clientMatch'>
          patch(id, { duplicate: data.duplicate, clientMatch: data.clientMatch })
        }
      } catch { /* ověření je jen nápověda, server duplicitu zkontroluje znovu při uložení */ }
    }, 500)
  }

  const needsAttention = (r: Row) => !r.hasText || r.duplicate !== null || r.state === 'failed' || missingFields(r.form).length > 0
  const isOpen = (r: Row) => expanded[r.id] ?? needsAttention(r)
  const open = rows.filter(r => r.state === 'ready' || r.state === 'failed')
  const savable = open.filter(r => missingFields(r.form).length === 0 && r.duplicate !== 'same')
  const incomplete = open.filter(r => missingFields(r.form).length > 0).length
  const reading = rows.filter(r => r.state === 'reading').length
  const busy = saving !== null

  async function saveAll() {
    const todo = savable
    setSaving({ done: 0, total: todo.length })
    let done = 0
    for (const row of todo) {
      patch(row.id, { state: 'saving', message: undefined })
      try {
        const fd = new FormData()
        fd.append('file', row.file)
        fd.append('data', JSON.stringify(payloadFromForm(row.form)))
        fd.append('status', status)
        if (row.createClient && !row.clientMatch) fd.append('createClient', '1')
        const res = await fetch('/api/import/pdf/save', { method: 'POST', body: fd })
        const data = await res.json().catch(() => null) as (ImportResult & { error?: string }) | null
        if (!res.ok || !data) {
          patch(row.id, { state: 'failed', message: data?.error ?? t('pdfRowFailed') })
        } else if (data.duplicates > 0) {
          patch(row.id, { state: 'duplicate' })
        } else {
          patch(row.id, { state: 'saved', clientCreated: data.clientsCreated > 0 })
          setTotals(s => ({ invoices: s.invoices + data.imported, clients: s.clients + data.clientsCreated, limited: s.limited + data.clientsSkippedByLimit }))
        }
      } catch {
        patch(row.id, { state: 'failed', message: t('pdfRowFailed') })
      }
      setSaving({ done: ++done, total: todo.length })
    }
    setSaving(null)
  }

  const fieldLabel: Record<PdfFormKey, string> = {
    invoice_number: t('pdfNumber'), variable_symbol: t('pdfVs'), issue_date: t('pdfIssue'), due_date: t('pdfDue'),
    client_name: t('pdfClient'), client_ico: t('pdfIco'), client_dic: t('pdfDic'), total: t('pdfTotal'),
    currency: t('pdfCurrency'), subtotal: t('pdfSubtotal'), vat_amount: t('pdfVat'),
  }

  // Záměrně obyčejná funkce, ne komponenta: komponenta uvnitř komponenty by se při každém psaní znovu vytvořila a pole by ztratilo fokus.
  function field(row: Row, k: PdfFormKey, { span, type = 'text', mode }: { span?: boolean; type?: string; mode?: 'decimal' | 'numeric' } = {}) {
    const value = row.form[k]
    const required = missingFields(row.form).includes(k)
    const fromPdf = row.recognized.includes(k) && value === row.original[k]
    const id = `${group}-${row.id}-${k}`
    return (
      <div key={k} className={cn(span && 'sm:col-span-2')}>
        <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-xs font-medium text-slate-600">
          <span>{fieldLabel[k]}</span>
          {required ? <span className="font-normal text-amber-700">{t('pdfFill')}</span> : fromPdf && <span className="font-normal text-slate-400">{t('pdfFromPdf')}</span>}
        </label>
        {k === 'currency' ? (
          <select id={id} value={value} onChange={e => edit(row.id, k, e.target.value)} disabled={busy}
            className={cn(inputClass, required ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200')}>
            <option value="">—</option>
            {PDF_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        ) : (
          <input id={id} type={type} inputMode={mode} value={value} onChange={e => edit(row.id, k, e.target.value)} disabled={busy}
            className={cn(inputClass, required ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200')} />
        )}
        {k === 'client_ico' && value && /^\d{8}$/.test(value) && !isValidCzIco(value) && <p className="mt-1 text-xs text-amber-700">{t('pdfIcoCheck')}</p>}
      </div>
    )
  }

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-start gap-3 p-5">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.75} />
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">{t('pdfTitle', { count: rows.length })}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{reading > 0 ? t('pdfReading', { done: rows.length - reading, total: rows.length }) : t('pdfIntro')}</p>
        </div>
      </div>

      <div className="divide-y divide-slate-100 border-t border-slate-100">
        {rows.map(row => (
          <div key={row.id} className="p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate text-sm font-medium text-slate-800">{row.file.name}</p>
              <div className="flex shrink-0 items-center gap-3 text-xs">
                <a href={row.url} target="_blank" rel="noreferrer" className="text-slate-500 underline underline-offset-2 hover:text-slate-900">{t('pdfShow')}</a>
                {(row.state === 'ready' || row.state === 'failed' || row.state === 'unreadable') && !busy && (
                  <button type="button" onClick={() => setRows(rs => rs.filter(r => r.id !== row.id))} className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900">
                    <X className="h-3.5 w-3.5" strokeWidth={2} />{t('pdfRemove')}
                  </button>
                )}
              </div>
            </div>

            {row.state === 'reading' && <p className="mt-3 text-sm text-slate-500">{t('readingFiles')}</p>}
            {row.state === 'unreadable' && <p className="mt-3 text-sm text-red-600">{row.message}</p>}
            {row.state === 'saved' && (
              <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><Check className="h-4 w-4" strokeWidth={2.25} />{t('pdfSaved')}</p>
            )}
            {row.state === 'duplicate' && <p className="mt-3 text-sm text-slate-600">{t('pdfSkippedDup')}</p>}
            {row.state === 'saving' && <p className="mt-3 text-sm text-slate-500">{t('pdfSavingOne')}</p>}

            {(row.state === 'ready' || row.state === 'failed') && (
              <div className="mt-3 space-y-3">
                {!row.hasText && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('pdfNoText')}</p>}
                {row.state === 'failed' && <p className="text-sm text-red-600">{row.message}</p>}
                {row.duplicate === 'same' && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('pdfDupSame')}</p>}
                {row.duplicate === 'number' && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('pdfDupNumber')}</p>}

                {isOpen(row) ? (
                  <>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                      {field(row, 'invoice_number')}
                      {field(row, 'variable_symbol', { mode: 'numeric' })}
                      {field(row, 'issue_date', { type: 'date' })}
                      {field(row, 'due_date', { type: 'date' })}
                      {field(row, 'client_name', { span: true })}
                      {field(row, 'client_ico', { mode: 'numeric' })}
                      {field(row, 'client_dic')}
                      {field(row, 'total', { mode: 'decimal' })}
                      {field(row, 'currency')}
                      {field(row, 'subtotal', { mode: 'decimal' })}
                      {field(row, 'vat_amount', { mode: 'decimal' })}
                    </div>
                    {(!row.form.subtotal || !row.form.vat_amount) && <p className="text-xs text-slate-500">{t('pdfSplitNote')}</p>}
                    {needsAttention(row) === false && !busy && (
                      <button type="button" onClick={() => setExpanded(e => ({ ...e, [row.id]: false }))} className="text-sm text-slate-500 underline underline-offset-2 hover:text-slate-900">{t('pdfCollapse')}</button>
                    )}
                  </>
                ) : (
                  <div className="flex items-start justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium tabular-nums text-slate-800">{row.form.invoice_number} · {row.form.client_name}</p>
                      <p className="mt-0.5 text-slate-500">{row.form.total} {row.form.currency} · {row.form.issue_date}</p>
                    </div>
                    {!busy && <button type="button" onClick={() => setExpanded(e => ({ ...e, [row.id]: true }))} className="shrink-0 text-slate-600 underline underline-offset-2 hover:text-slate-900">{t('pdfEdit')}</button>}
                  </div>
                )}

                {row.clientMatch
                  ? <p className="text-sm text-slate-600">{t('pdfClientKnown', { name: row.clientMatch.name })}</p>
                  : row.form.client_name.trim() && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
                      <input type="checkbox" checked={row.createClient} disabled={busy} onChange={e => patch(row.id, { createClient: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-brand focus:ring-brand" />
                      {t('pdfClientAdd')}
                    </label>
                  )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="space-y-4 border-t border-slate-100 p-5">
        {totals.invoices > 0 && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" strokeWidth={2.25} />
            <div className="text-sm">
              <p className="font-semibold text-slate-900">{`${t('importedInvoices', { count: totals.invoices })}${totals.clients > 0 ? t('newClients', { count: totals.clients }) : ''}`}</p>
              <div className="mt-2 flex flex-wrap gap-4">
                <Link href="/invoices" className="font-medium text-slate-900 underline underline-offset-2">{t('invoices')}</Link>
                {totals.clients > 0 && <Link href="/clients" className="font-medium text-slate-900 underline underline-offset-2">{t('clients')}</Link>}
              </div>
            </div>
          </div>
        )}
        {savable.length > 0 && <StatusChoice value={status} onChange={setStatus} count={savable.length} legend={t('pdfStatusLegend', { count: savable.length })} />}
        {incomplete > 0 && <p className="text-sm text-amber-700">{t('pdfNeedFields', { count: incomplete })}</p>}
        {savable.length > 0 && (
          <button
            type="button"
            onClick={saveAll}
            disabled={busy || reading > 0}
            className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-dark active:scale-[0.99] disabled:opacity-60 sm:w-auto"
          >
            {saving ? t('pdfSaving', { done: saving.done, total: saving.total }) : t('pdfSave', { count: savable.length })}
          </button>
        )}
      </div>
    </section>
  )
}
