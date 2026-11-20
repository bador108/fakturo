'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Upload } from 'lucide-react'
import { cn } from '@/lib/utils'

const ACCEPT = '.zip,.isdoc,.isdocx,.xml,.csv,.txt,.pdf,application/pdf'

export function ImportDropzone({ onFiles, busy }: { onFiles: (files: File[]) => void; busy: boolean }) {
  const t = useTranslations('importPage')
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <div
      onDragOver={e => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        e.preventDefault()
        setOver(false)
        if (!busy && e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files))
      }}
      className={cn(
        'flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors',
        over ? 'border-brand bg-brand-soft' : 'border-slate-200 bg-white',
      )}
    >
      <Upload className="h-7 w-7 text-slate-400" strokeWidth={1.75} />
      <p className="mt-3 text-[15px] font-medium text-slate-900">{busy ? t('readingFiles') : t('dropHere')}</p>
      <p className="mt-1 text-sm text-slate-500">{t('dropFormats')}</p>
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="mt-5 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-dark active:scale-[0.98] disabled:opacity-50"
      >
        {t('chooseFiles')}
      </button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT}
        className="hidden"
        onChange={e => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files))
          e.target.value = ''
        }}
      />
    </div>
  )
}
