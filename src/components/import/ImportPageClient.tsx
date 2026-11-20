'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { readImportFiles, type ReadResult } from '@/lib/import/files'
import type { ImportResult } from '@/lib/import/types'
import { FREE_CLIENT_LIMIT } from '@/lib/plan-limits'
import { SourceGuide } from './SourceGuide'
import { ImportDropzone } from './ImportDropzone'
import { InvoiceImportCard } from './InvoiceImportCard'
import { CsvImportCard } from './CsvImportCard'
import { PdfImportCard } from './PdfImportCard'
import { ManualImportRequest } from './ManualImportRequest'

function Summary({ result, kind }: { result: ImportResult; kind: 'invoices' | 'clients' }) {
  const t = useTranslations('importPage')
  const d = result.duplicates
  const lines = [
    d > 0 && t('duplicates', { count: d }),
    result.invalid > 0 && t('invalid', { count: result.invalid }),
    result.clientsSkippedByLimit > 0 && t('clientLimit', { limit: FREE_CLIENT_LIMIT, count: result.clientsSkippedByLimit }),
  ].filter(Boolean) as string[]
  const n = result.imported
  const c = result.clientsCreated
  const headline = kind === 'invoices'
    ? `${t('importedInvoices', { count: n })}${c > 0 ? t('newClients', { count: c }) : ''}`
    : t('importedClients', { count: n })
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
      <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" strokeWidth={2.25} />
      <div className="text-sm">
        <p className="text-[15px] font-semibold text-slate-900">{headline}</p>
        {lines.map(l => <p key={l} className="mt-1 text-slate-600">{l}</p>)}
        <div className="mt-3 flex flex-wrap gap-4">
          <Link href="/invoices" className="font-medium text-slate-900 underline underline-offset-2">{t('invoices')}</Link>
          <Link href="/clients" className="font-medium text-slate-900 underline underline-offset-2">{t('clients')}</Link>
          {result.clientsSkippedByLimit > 0 && <Link href="/cenik" className="font-medium text-slate-900 underline underline-offset-2">{t('pricing')}</Link>}
        </div>
      </div>
    </div>
  )
}

export function ImportPageClient() {
  const t = useTranslations('importPage')
  const [busy, setBusy] = useState(false)
  const [read, setRead] = useState<ReadResult | null>(null)
  const [readId, setReadId] = useState(0)
  const [results, setResults] = useState<Record<string, { result: ImportResult; kind: 'invoices' | 'clients' }>>({})

  async function onFiles(files: File[]) {
    setBusy(true)
    try {
      setRead(await readImportFiles(files))
      setReadId(id => id + 1)
      setResults({})
    } finally {
      setBusy(false)
    }
  }

  const done = (key: string) => (result: ImportResult, kind: 'invoices' | 'clients' = 'invoices') =>
    setResults(prev => ({ ...prev, [key]: { result, kind } }))
  const xlsx = read?.unsupported.filter(n => /\.xlsx?$/i.test(n)) ?? []
  const other = read ? [...read.unsupported.filter(n => !/\.xlsx?$/i.test(n)), ...read.failed] : []
  const nothing = read && !read.invoices.length && !read.tables.length && !read.pdfs.length

  return (
    <div className="max-w-page space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
          {t('intro')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <ImportDropzone onFiles={onFiles} busy={busy} />

          {nothing && <p className="text-sm text-amber-700">{t('nothing')}</p>}
          {xlsx.length > 0 && <p className="text-sm text-amber-700">{t('excel', { files: xlsx.join(', ') })}</p>}
          {other.length > 0 && <p className="text-sm text-slate-500">{t('unread', { files: other.join(', ') })}</p>}

          {read && read.pdfsSkipped.length > 0 && <p className="text-sm text-amber-700">{t('pdfSkippedFiles', { files: read.pdfsSkipped.join(', ') })}</p>}

          {read && read.pdfs.length > 0 && <PdfImportCard key={`pdf-${readId}`} files={read.pdfs} />}

          {read && read.invoices.length > 0 && (
            results.isdoc ? <Summary {...results.isdoc} /> : <InvoiceImportCard key={`isdoc-${readId}`} invoices={read.invoices} onImported={done('isdoc')} />
          )}
          {read?.tables.map((t, i) => {
            const key = `csv-${i}`
            return results[key] ? <Summary key={key} {...results[key]} /> : <CsvImportCard key={`${key}-${readId}`} table={t} onImported={done(key)} />
          })}
        </div>

        <div className="space-y-4">
          <SourceGuide />
          <ManualImportRequest />
        </div>
      </div>
    </div>
  )
}
