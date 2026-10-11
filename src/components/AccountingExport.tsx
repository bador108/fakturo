'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import type { ExportFormat } from '@/lib/exportFormats'

const LABEL: Record<ExportFormat, string> = {
  pohoda: 'Pohoda XML',
  isdoc: 'ISDOC',
  ubl: 'UBL (Peppol)',
  xero: 'Xero CSV',
  quickbooks: 'QuickBooks CSV',
}

function exportUrl(format: ExportFormat, year: number, token?: string): string {
  const base = format === 'pohoda' ? `/api/export/pohoda?year=${year}` : `/api/export/accounting?format=${format}&year=${year}`
  return token ? `${base}&ucetni=${encodeURIComponent(token)}` : base
}

/** Roční export vystavených faktur do účetních programů. `token` = stahuje účetní přes sdílený odkaz. */
export function AccountingExport({ formats, yearLabel, token }: { formats: ExportFormat[]; yearLabel: string; token?: string }) {
  const [year, setYear] = useState(new Date().getFullYear())

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={yearLabel}
        value={year}
        onChange={e => setYear(Number(e.target.value))}
        className="text-sm border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-soft"
      >
        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
      {formats.map(format => (
        <a
          key={format}
          href={exportUrl(format, year, token)}
          className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium px-3.5 py-1.5 rounded-lg transition shadow-sm"
        >
          <Download className="h-4 w-4 text-slate-500" />
          {LABEL[format]}
        </a>
      ))}
    </div>
  )
}
