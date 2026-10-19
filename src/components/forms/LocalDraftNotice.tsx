'use client'

import { Check, History, Info } from 'lucide-react'
import { formDraftCopy } from '@/lib/forms/form-copy'

export type LocalDraftNoticeState = 'saved' | 'restored' | 'unavailable' | 'conflict' | null

type Props = {
  state: LocalDraftNoticeState
  locale: string
  onDiscard: () => void
  receipt?: boolean
}

export function LocalDraftNotice({ state, locale, onDiscard, receipt = false }: Props) {
  if (!state && !receipt) return null

  const copy = formDraftCopy(locale)
  const canDiscard = state === 'saved' || state === 'restored'
  const Icon = state === 'restored' ? History : state === 'saved' ? Check : Info

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 text-sm text-slate-600">
      <span className="mt-0.5 shrink-0 rounded-full bg-emerald-50 p-1.5 text-emerald-700" aria-hidden="true">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div role="status" aria-live="polite">
          {state && <p className="leading-relaxed">{copy[state]}</p>}
          {receipt && <p className="mt-1 text-xs leading-relaxed text-slate-500">{copy.receipt}</p>}
        </div>
        {canDiscard && (
          <button
            type="button"
            onClick={onDiscard}
            className="rounded-sm text-xs font-medium text-emerald-700 underline decoration-emerald-200 underline-offset-4 transition hover:text-emerald-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600"
          >
            {copy.discard}
          </button>
        )}
      </div>
    </div>
  )
}
