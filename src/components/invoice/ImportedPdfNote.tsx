'use client'

import { useTranslations } from 'next-intl'
import { FileText } from 'lucide-react'

// Faktura importovaná z PDF: Fakturo k ní nevytváří nový PDF, platí původní soubor, který si uživatel nahrál.
export function ImportedPdfNote({ invoiceId, fileName }: { invoiceId: string; fileName: string | null }) {
  const t = useTranslations('importPage')
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" strokeWidth={1.75} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-slate-900">{t('pdfOriginalTitle')}</p>
          <p className="mt-0.5 text-sm text-slate-500">{t('pdfOriginalText')}</p>
          {fileName && <p className="mt-2 truncate text-xs text-slate-400">{fileName}</p>}
          <a href={`/api/invoices/${invoiceId}/original`} className="mt-3 inline-block text-sm font-medium text-slate-900 underline underline-offset-2">{t('pdfDownload')}</a>
        </div>
      </div>
    </div>
  )
}
