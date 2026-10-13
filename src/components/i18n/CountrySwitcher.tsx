'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CountryFlag } from './CountryFlag'
import { CountryList } from './CountryList'
import { useCountry } from './useCountry'

// Tlačítko s vlajkou: otevře seznam zemí. Na mobilu jako spodní panel. V horní liště se otevírá dolů,
// v patičce postranního panelu appky nahoru (placement="top-start").
// Spodní panel na mobilu je fixed, jenže navbar má backdrop-blur a drawer transform — oboje z předka dělá
// kotvu pro fixed potomky, takže panel vyjel mimo obrazovku. Proto se na mobilu vykresluje přes portál do body.
export function CountrySwitcher({ className, compact = false, placement = 'bottom-end' }: { className?: string; compact?: boolean; placement?: 'bottom-end' | 'top-start' }) {
  const t = useTranslations('country')
  const { country, apply, locale } = useCountry()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [mobile, setMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setMobile(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!ref.current?.contains(target) && !panelRef.current?.contains(target)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const sheet = (
    <>
      <div className="fixed inset-0 z-[60] bg-black/20 sm:hidden" aria-hidden />
      <div
        ref={panelRef}
        className={cn(
          'fixed inset-x-0 bottom-0 z-[70] max-h-[75dvh] overflow-y-auto rounded-t-3xl border-t border-slate-100 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-20px_60px_-20px_rgba(15,23,42,0.3)] sm:absolute sm:inset-x-auto sm:z-50 sm:w-80 sm:rounded-2xl sm:border sm:pb-3 sm:shadow-[0_20px_50px_-20px_rgba(15,23,42,0.35)] animate-[picker-in_0.2s_cubic-bezier(0.16,1,0.3,1)]',
          placement === 'top-start' ? 'sm:bottom-12 sm:left-0 sm:max-h-[70vh]' : 'sm:bottom-auto sm:right-0 sm:top-12',
        )}
      >
        <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">{t('switcherLabel')}</p>
        <CountryList locale={locale} selected={country} onSelect={code => { setOpen(false); apply(code) }} />
        <p className="px-3 pb-1 pt-3 text-xs leading-relaxed text-slate-400">{t('switcherHint')}</p>
      </div>
    </>
  )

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

      {open && (mobile ? createPortal(sheet, document.body) : sheet)}
    </div>
  )
}
