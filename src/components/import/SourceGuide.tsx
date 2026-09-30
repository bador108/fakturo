'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

// Krátký návod, jak data z předchozí aplikace vyexportovat. Cesty v menu podle nápovědy jednotlivých aplikací.
const SOURCE_IDS = ['fakturoid', 'idoklad', 'money', 'other'] as const
const SOURCE_NAMES: Record<string, string> = { fakturoid: 'Fakturoid', idoklad: 'iDoklad', money: 'Money S3' }

export function SourceGuide() {
  const t = useTranslations('importPage')
  const SOURCES = SOURCE_IDS.map(id => ({ id, label: SOURCE_NAMES[id] ?? t('other'), steps: t.raw(`guide.${id}`) as string[] }))
  const [active, setActive] = useState<string>(SOURCES[0].id)
  const source = SOURCES.find(s => s.id === active)!
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{t('fromWhere')}</p>
      <div role="tablist" className="mt-3 flex flex-wrap gap-1.5">
        {SOURCES.map(s => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === active}
            onClick={() => setActive(s.id)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm transition',
              s.id === active ? 'bg-brand text-white' : 'border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <ol className="mt-4 space-y-2.5">
        {source.steps.map((step, i) => (
          <li key={step} className="flex gap-3 text-sm leading-relaxed text-slate-600">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-500">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  )
}
