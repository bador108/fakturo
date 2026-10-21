'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Paperclip } from 'lucide-react'

// Když export neumíme přečíst sami: soubor dorazí do Zpráv a data převedeme ručně (slib z landing page).
export function ManualImportRequest() {
  const t = useTranslations('importPage')
  const [files, setFiles] = useState<File[]>([])
  const [source, setSource] = useState('')
  const [note, setNote] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function send() {
    if (state === 'sending') return
    setError(null)
    setState('sending')
    const fd = new FormData()
    files.forEach(f => fd.append('files', f))
    fd.append('source', source)
    fd.append('note', note)
    try {
      const res = await fetch('/api/import/request', { method: 'POST', body: fd })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        setError(data?.error ?? t('requestFailed'))
        setState('idle')
        return
      }
      setState('sent')
    } catch {
      setError(t('requestFailed'))
      setState('idle')
    }
  }

  if (state === 'sent') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <Check className="mt-0.5 h-5 w-5 text-emerald-600" strokeWidth={2.25} />
        <div>
          <p className="text-[15px] font-semibold text-slate-900">{t('requestSentTitle')}</p>
          <p className="mt-0.5 text-sm text-slate-500">{t('requestSentText')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <p className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">{t('requestTitle')}</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-500">{t('requestText')}</p>
      <div className="mt-4 grid gap-3">
        <input
          value={source}
          onChange={e => setSource(e.target.value)}
          placeholder={t('sourcePlaceholder')}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50">
          <Paperclip className="h-4 w-4 shrink-0" />
          <span className="truncate">{files.length ? files.map(f => f.name).join(', ') : t('attach')}</span>
          <input type="file" multiple className="hidden" onChange={e => setFiles(Array.from(e.target.files ?? []))} />
        </label>
      </div>
      <textarea
        value={note}
        onChange={e => setNote(e.target.value)}
        rows={2}
        placeholder={t('notePlaceholder')}
        className="mt-3 block w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand"
      />
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <button
        type="button"
        onClick={send}
        disabled={!files.length || state === 'sending'}
        className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50"
      >
        {state === 'sending' ? t('sending') : t('sendExport')}
      </button>
    </div>
  )
}
