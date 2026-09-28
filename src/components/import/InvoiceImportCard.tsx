'use client'

import { useState } from 'react'
import { FileArchive } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { ImportInvoice, ImportResult } from '@/lib/import/types'
import { StatusChoice } from './StatusChoice'
import { sendInBatches } from './sendBatches'

const TYPE_LABEL: Record<ImportInvoice['invoice_type'], string> = { faktura: '', zalohova: 'záloha', opravny: 'opravný' }

// Náhled faktur z ISDOC souborů a jejich převod.
export function InvoiceImportCard({ invoices, onImported }: { invoices: ImportInvoice[]; onImported: (r: ImportResult) => void }) {
  const [status, setStatus] = useState<'paid' | 'sent'>('paid')
  const [done, setDone] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const sorted = [...invoices].sort((a, b) => b.issue_date.localeCompare(a.issue_date))
  const clientCount = new Set(invoices.map(i => i.client.ico || i.client.name)).size
  const unknownPaid = invoices.filter(i => i.paid === null).length
  const running = done !== null

  async function run() {
    setError(null)
    setDone(0)
    try {
      onImported(await sendInBatches('invoices', invoices, status, setDone))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import se nepodařilo dokončit')
      setDone(null)
    }
  }

  return (
    <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">
      <div className="flex items-start gap-3 p-5">
        <FileArchive className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.75} />
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">
            {invoices.length} {invoices.length === 1 ? 'faktura' : invoices.length < 5 ? 'faktury' : 'faktur'} z ISDOC
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {clientCount} {clientCount === 1 ? 'odběratel' : clientCount < 5 ? 'odběratelé' : 'odběratelů'} · i s položkami a DPH · chybějící klienty založíme do adresáře
          </p>
        </div>
      </div>

      <div className="stagger divide-y divide-slate-50 border-y border-slate-100">
        {sorted.slice(0, 6).map((inv, i) => (
          <div key={`${inv.invoice_number}-${i}`} className="flex items-center gap-3 px-5 py-2.5 text-sm">
            <span className="w-28 shrink-0 truncate font-medium tabular-nums text-slate-700">{inv.invoice_number}</span>
            <span className="min-w-0 flex-1 truncate text-slate-600">{inv.client.name}</span>
            {TYPE_LABEL[inv.invoice_type] && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">{TYPE_LABEL[inv.invoice_type]}</span>}
            <span className="hidden w-24 shrink-0 text-right text-slate-400 sm:block">{formatDate(inv.issue_date)}</span>
            <span className="w-28 shrink-0 text-right font-medium tabular-nums text-slate-800">{formatCurrency(inv.total ?? 0, inv.currency)}</span>
          </div>
        ))}
        {invoices.length > 6 && <p className="px-5 py-2.5 text-xs text-slate-400">a dalších {invoices.length - 6}</p>}
      </div>

      <div className="space-y-4 p-5">
        {unknownPaid > 0 && <StatusChoice value={status} onChange={setStatus} count={unknownPaid} />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={run}
          disabled={running}
          className="w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-dark active:scale-[0.99] disabled:opacity-60 sm:w-auto"
        >
          {running ? `Převádím… ${done} z ${invoices.length}` : `Převést ${invoices.length} ${invoices.length === 1 ? 'fakturu' : invoices.length < 5 ? 'faktury' : 'faktur'}`}
        </button>
      </div>
    </section>
  )
}
