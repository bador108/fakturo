'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Copy } from 'lucide-react'

// label / copiedLabel přepíšou texty (veřejná faktura je v jazyce dokladu)
export function CopyButton({ value, label, copiedLabel }: { value: string; label?: string; copiedLabel?: string }) {
  const t = useTranslations('common')
  const [copied, setCopied] = useState(false)
  const text = label ?? t('copy')

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Schránka může být zablokovaná (starší prohlížeč, iframe) — hodnotu si uživatel označí ručně.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${text}: ${value}`}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? copiedLabel ?? t('copied') : text}
    </button>
  )
}
