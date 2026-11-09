'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { useAppCountry } from '@/components/i18n/AppCountry'
import { Calendar, type CalendarShortcut } from './calendar'
import { formatShort, todayIso } from './calendar-utils'

interface DatePickerProps {
  label?: string
  value: string
  onChange: (iso: string) => void
  shortcuts?: CalendarShortcut[]
  className?: string
  labelClassName?: string
  /** Doplňkové třídy tlačítka (např. tokeny veřejného webu v generátoru). */
  triggerClassName?: string
}

const POPOVER_WIDTH = 310
const POPOVER_HEIGHT = 420

// Výběr data místo systémového kalendáře prohlížeče. Hodnota je pořád YYYY-MM-DD, jako u <input type="date">.
export function DatePicker({ label, value, onChange, shortcuts, className, labelClassName, triggerClassName }: DatePickerProps) {
  const t = useTranslations('common')
  const { formatLocale } = useAppCountry()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [place, setPlace] = useState({ right: false, up: false })
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function toggle() {
    if (!open && triggerRef.current) {
      // Popover se otevře tam, kde se vejde — u pravého okraje zarovnaný doprava, u spodního nahoru.
      const r = triggerRef.current.getBoundingClientRect()
      setPlace({
        right: r.left + POPOVER_WIDTH > window.innerWidth - 12,
        up: window.innerHeight - r.bottom < POPOVER_HEIGHT && r.top > POPOVER_HEIGHT,
      })
    }
    setOpen(o => !o)
  }

  function select(iso: string) {
    onChange(iso)
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div ref={rootRef} className={cn('relative flex flex-col gap-1', className)}>
      {label && <label htmlFor={id} className={cn('text-sm font-medium text-slate-600', labelClassName)}>{label}</label>}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          'flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm tabular-nums text-slate-900 transition',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:border-transparent',
          open ? 'border-transparent ring-2 ring-brand' : cn('border-slate-200 hover:border-slate-300', triggerClassName),
        )}
      >
        <span className={cn('truncate', !value && 'text-slate-300')}>{value ? formatShort(value, formatLocale) : t('pickDate')}</span>
        <CalendarDays className={cn('h-4 w-4 shrink-0 transition-colors', open ? 'text-slate-900' : 'text-slate-400')} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={label ? t('datePickerFor', { label }) : t('datePicker')}
          className={cn(
            'absolute z-50 rounded-2xl border border-slate-200 bg-white p-3',
            'shadow-[0_4px_12px_rgba(15,23,42,0.05),0_24px_48px_-12px_rgba(15,23,42,0.18)]',
            'animate-[picker-in_0.2s_cubic-bezier(0.16,1,0.3,1)_both]',
            place.right ? 'right-0' : 'left-0',
            place.up ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top',
          )}
        >
          <Calendar value={value} onSelect={select} shortcuts={shortcuts ?? [{ label: t('today'), value: todayIso() }]} />
        </div>
      )}
    </div>
  )
}
