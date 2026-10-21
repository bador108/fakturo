'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CountryFlag } from './CountryFlag'
import { CountryList } from './CountryList'
import { useCountry } from './useCountry'
import { useToast } from '@/components/Toast'

// Tlačítko s vlajkou: otevře seznam zemí. Na mobilu jako spodní panel. V horní liště se otevírá dolů,
// v patičce postranního panelu appky nahoru (placement="top-start").
export function CountrySwitcher({ className, compact = false, placement = 'bottom-end' }: { className?: string; compact?: boolean; placement?: 'bottom-end' | 'top-start' }) {
  const t = useTranslations('country')
  const tc = useTranslations('common')
  const { showError } = useToast()
  const { country, apply, locale } = useCountry()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t('switcherLabel')}
        className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-black/[0.04]"
      >
        <CountryFlag code={country} />
        {!compact && <span className="uppercase tracking-wide">{locale}</span>}
        <ChevronDown className={cn('h-3.5 w-3.5 text-slate-400 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20 sm:hidden" aria-hidden />
          <div
            className={cn(
              'fixed inset-x-0 bottom-0 z-50 max-h-[75dvh] overflow-y-auto rounded-t-3xl border-t border-slate-100 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-20px_rgba(15,23,42,0.3)] sm:absolute sm:inset-x-auto sm:w-80 sm:rounded-2xl sm:border sm:pb-3 sm:shadow-[0_20px_50px_-20px_rgba(15,23,42,0.35)] animate-[picker-in_0.2s_cubic-bezier(0.16,1,0.3,1)]',
              placement === 'top-start' ? 'sm:bottom-12 sm:left-0 sm:max-h-[70vh]' : 'sm:bottom-auto sm:right-0 sm:top-12',
            )}
          >
            <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">{t('switcherLabel')}</p>
            <CountryList locale={locale} selected={country} onSelect={code => { setOpen(false); void apply(code).catch(() => showError(tc('error'))) }} />
            <p className="px-3 pb-1 pt-3 text-xs leading-relaxed text-slate-400">{t('switcherHint')}</p>
          </div>
        </>
      )}
    </div>
  )
}
