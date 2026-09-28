'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { readImportFiles, type ReadResult } from '@/lib/import/files'
import type { ImportResult } from '@/lib/import/types'
import { FREE_CLIENT_LIMIT } from '@/lib/plan-limits'
import { SourceGuide } from './SourceGuide'
import { ImportDropzone } from './ImportDropzone'
import { InvoiceImportCard } from './InvoiceImportCard'
import { CsvImportCard } from './CsvImportCard'
import { ManualImportRequest } from './ManualImportRequest'

// 1 faktura, 2–4 faktury, 0 a 5+ faktur
const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many)

function Summary({ result, kind }: { result: ImportResult; kind: 'invoices' | 'clients' }) {
  const d = result.duplicates
  const lines = [
    d > 0 && `${d} ${plural(d, 'záznam', 'záznamy', 'záznamů')} už ve Fakturu ${plural(d, 'byl', 'byly', 'bylo')}, ${d === 1 ? 'přeskočili jsme ho' : 'přeskočili jsme je'}.`,
    result.invalid > 0 && `${result.invalid} ${plural(result.invalid, 'záznam', 'záznamy', 'záznamů')} nešlo přečíst (chybí číslo, datum nebo název).`,
    result.clientsSkippedByLimit > 0 && `Do Free plánu se vejde ${FREE_CLIENT_LIMIT} klientů, dalších ${result.clientsSkippedByLimit} jsme do adresáře nepřidali.`,
  ].filter(Boolean) as string[]
  const n = result.imported
  const c = result.clientsCreated
  const headline = kind === 'invoices'
    ? `Převedeno ${n} ${plural(n, 'faktura', 'faktury', 'faktur')}${c > 0 ? ` · ${c} ${plural(c, 'nový klient', 'noví klienti', 'nových klientů')}` : ''}`
    : `Do adresáře ${plural(n, 'přibyl', 'přibyli', 'přibylo')} ${n} ${plural(n, 'klient', 'klienti', 'klientů')}`
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5">
      <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" strokeWidth={2.25} />
      <div className="text-sm">
        <p className="text-[15px] font-semibold text-slate-900">{headline}</p>
        {lines.map(l => <p key={l} className="mt-1 text-slate-600">{l}</p>)}
        <div className="mt-3 flex flex-wrap gap-4">
          <Link href="/invoices" className="font-medium text-slate-900 underline underline-offset-2">Faktury</Link>
          <Link href="/clients" className="font-medium text-slate-900 underline underline-offset-2">Klienti</Link>
          {result.clientsSkippedByLimit > 0 && <Link href="/cenik" className="font-medium text-slate-900 underline underline-offset-2">Ceník</Link>}
        </div>
      </div>
    </div>
  )
}

export function ImportPageClient() {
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
  const nothing = read && !read.invoices.length && !read.tables.length

  return (
    <div className="max-w-page space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Převod dat</h1>
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
          Přenes si faktury a klienty z Fakturoidu, iDokladu, Money S3 nebo z tabulky. Nic se nepřepíše, co už ve Fakturu máš, přeskočíme.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <ImportDropzone onFiles={onFiles} busy={busy} />

          {nothing && <p className="text-sm text-amber-700">V souborech jsme nenašli žádné faktury ani tabulku. Zkontroluj export podle návodu, nebo nám ho pošli níže.</p>}
          {xlsx.length > 0 && <p className="text-sm text-amber-700">Soubory Excelu ({xlsx.join(', ')}) ulož jako CSV a nahraj znovu.</p>}
          {other.length > 0 && <p className="text-sm text-slate-500">Nepřečetli jsme: {other.join(', ')}</p>}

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
