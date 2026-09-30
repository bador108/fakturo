'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Table2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFormat } from '@/components/i18n/AppCountry'
import type { CsvTable } from '@/lib/import/csv'
import { CLIENT_FIELDS, INVOICE_FIELDS, guessKind, guessMapping, rowsToClients, rowsToInvoices, type CsvKind, type Mapping } from '@/lib/import/mapping'
import type { ImportResult } from '@/lib/import/types'
import { StatusChoice } from './StatusChoice'
import { sendInBatches } from './sendBatches'

// CSV tabulka: odhadneme, jestli jde o klienty, nebo seznam faktur, a přiřadíme sloupce. Obojí jde opravit.
export function CsvImportCard({ table, onImported }: { table: CsvTable; onImported: (r: ImportResult, kind: CsvKind) => void }) {
  const t = useTranslations('importPage')
  const tField = t as unknown as (key: string) => string
  const { money, date } = useFormat()
  const [kind, setKind] = useState<CsvKind>(() => guessKind(table))
  const fields = kind === 'clients' ? CLIENT_FIELDS : INVOICE_FIELDS
  const [mappings, setMappings] = useState<Record<CsvKind, Mapping>>(() => ({
    clients: guessMapping(table.headers, CLIENT_FIELDS),
    invoices: guessMapping(table.headers, INVOICE_FIELDS),
  }))
  const mapping = mappings[kind]
  const [status, setStatus] = useState<'paid' | 'sent'>('paid')
  const [done, setDone] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const clients = useMemo(() => (kind === 'clients' ? rowsToClients(table, mapping) : []), [kind, table, mapping])
  const invoices = useMemo(() => (kind === 'invoices' ? rowsToInvoices(table, mapping) : []), [kind, table, mapping])
  const items = kind === 'clients' ? clients : invoices
  const missing = fields.filter(f => f.required && !(mapping[f.key] >= 0)).map(f => tField(`fields.${f.key}`))
  const unknownPaid = invoices.filter(i => i.paid === null).length

  async function run() {
    setError(null)
    setDone(0)
    try {
      onImported(await sendInBatches(kind, items, status, setDone), kind)
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : t('failed'))
      setDone(null)
    }
  }


  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div className="flex items-start gap-3">
          <Table2 className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.75} />
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">{table.fileName}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{t('rowsCols', { rows: table.rows.length, cols: table.headers.length })}</p>
          </div>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-sm">
          {(['clients', 'invoices'] as const).map(k => (
            <button key={k} type="button" onClick={() => setKind(k)}
              className={cn('rounded-md px-3 py-1.5 transition', kind === k ? 'bg-white font-medium text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
              {k === 'clients' ? t('clients') : t('invoices')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-4 gap-y-3 border-t border-slate-100 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(f => (
          <label key={f.key} className="block">
            <span className="text-xs font-medium text-slate-600">{tField(`fields.${f.key}`)}{f.required && <span className="text-slate-400">{t('required')}</span>}</span>
            <select
              value={mapping[f.key] ?? -1}
              onChange={e => setMappings(m => ({ ...m, [kind]: { ...m[kind], [f.key]: Number(e.target.value) } }))}
              className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand"
            >
              <option value={-1}>{t('unused')}</option>
              {table.headers.map((h, i) => <option key={`${h}-${i}`} value={i}>{h || t('column', { n: i + 1 })}</option>)}
            </select>
          </label>
        ))}
      </div>

      <div className="stagger divide-y divide-slate-50 border-y border-slate-100 text-sm">
        {kind === 'clients'
          ? clients.slice(0, 5).map((c, i) => (
            <div key={i} className="flex gap-3 px-5 py-2.5">
              <span className="min-w-0 flex-1 truncate font-medium text-slate-700">{c.name}</span>
              <span className="w-24 shrink-0 tabular-nums text-slate-500">{c.ico ?? '—'}</span>
              <span className="hidden w-48 shrink-0 truncate text-slate-400 sm:block">{c.email ?? c.city ?? ''}</span>
            </div>
          ))
          : invoices.slice(0, 5).map((inv, i) => (
            <div key={i} className="flex gap-3 px-5 py-2.5">
              <span className="w-28 shrink-0 truncate font-medium tabular-nums text-slate-700">{inv.invoice_number}</span>
              <span className="min-w-0 flex-1 truncate text-slate-600">{inv.client.name}</span>
              <span className="hidden w-24 shrink-0 text-right text-slate-400 sm:block">{date(inv.issue_date)}</span>
              <span className="w-28 shrink-0 text-right font-medium tabular-nums text-slate-800">{money(inv.total ?? 0, inv.currency)}</span>
            </div>
          ))}
        {!items.length && <p className="px-5 py-4 text-sm text-slate-400">{t('noRows')}</p>}
      </div>

      <div className="space-y-4 p-5">
        {kind === 'invoices' && unknownPaid > 0 && <StatusChoice value={status} onChange={setStatus} count={unknownPaid} />}
        {kind === 'invoices' && <p className="text-xs text-slate-500">{t('csvNoItems')}</p>}
        {missing.length > 0 && <p className="text-sm text-amber-700">{t('assignMissing', { fields: missing.join(', ') })}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={run}
          disabled={done !== null || missing.length > 0 || !items.length}
          className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-dark active:scale-[0.99] disabled:opacity-50 sm:w-auto"
        >
          {done !== null ? t('converting', { done, total: items.length }) : kind === 'clients' ? t('convertClients', { count: items.length }) : t('convertInvoices', { count: items.length })}
        </button>
      </div>
    </section>
  )
}
