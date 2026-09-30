'use client'

import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLocale, useTranslations } from 'next-intl'
import { addDays, addMonths, formatLong, monthGrid, monthNames, parseIso, toIso, todayIso, weekdayNames } from './calendar-utils'

export interface CalendarShortcut {
  label: string
  value: string
}

interface CalendarProps {
  value: string
  onSelect: (iso: string) => void
  shortcuts?: CalendarShortcut[]
}

const navBtn = 'grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand'

// Kalendář v popoveru: dny v měsíci, po kliknutí na název měsíce přehled měsíců v roce.
// Klávesnice: šipky po dnech a týdnech, PageUp/PageDown po měsících (se Shiftem po letech), Home/End začátek a konec týdne.
export function Calendar({ value, onSelect, shortcuts }: CalendarProps) {
  const locale = useLocale()
  const t = useTranslations('common')
  const MONTHS = monthNames(locale)
  const WEEKDAYS = weekdayNames(locale)
  const today = todayIso()
  const start = parseIso(value) ?? parseIso(today)!
  const [view, setView] = useState({ y: start.y, m: start.m })
  const [mode, setMode] = useState<'days' | 'months'>('days')
  const [focused, setFocused] = useState(toIso(start.y, start.m, start.d))
  const gridRef = useRef<HTMLDivElement>(null)

  // Zaměřený den drží fokus i po přepnutí měsíce klávesnicí.
  useEffect(() => {
    if (mode !== 'days') return
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${focused}"]`)?.focus({ preventScroll: true })
  }, [focused, mode])

  function moveFocus(iso: string) {
    const p = parseIso(iso)!
    setView({ y: p.y, m: p.m })
    setFocused(iso)
  }

  function onGridKey(e: KeyboardEvent) {
    const p = parseIso(focused)!
    const weekday = (new Date(p.y, p.m, p.d, 12).getDay() + 6) % 7
    const next: Record<string, () => string> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -weekday),
      End: () => addDays(focused, 6 - weekday),
      PageUp: () => addMonths(focused, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focused, e.shiftKey ? 12 : 1),
    }
    if (!next[e.key]) return
    e.preventDefault()
    moveFocus(next[e.key]())
  }

  const shiftView = (months: number) => {
    const d = new Date(view.y, view.m + months, 1, 12)
    setView({ y: d.getFullYear(), m: d.getMonth() })
  }

  const cells = monthGrid(view.y, view.m)
  // Tabulátorem se vždy dá do mřížky dostat, i když zaměřený den leží v jiném měsíci.
  const tabIso = cells.some(c => c.iso === focused) ? focused : toIso(view.y, view.m, 1)

  return (
    <div className="w-[284px] select-none">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMode(mode === 'days' ? 'months' : 'days')}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[15px] font-semibold tracking-[-0.01em] text-slate-900 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          aria-label={mode === 'days' ? t('pickMonth') : t('backToDays')}
        >
          {mode === 'days' ? `${MONTHS[view.m]} ${view.y}` : view.y}
          <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', mode === 'months' && 'rotate-180')} />
        </button>
        <div className="flex gap-0.5">
          <button type="button" className={navBtn} onClick={() => shiftView(mode === 'days' ? -1 : -12)} aria-label={mode === 'days' ? t('prevMonth') : t('prevYear')}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className={navBtn} onClick={() => shiftView(mode === 'days' ? 1 : 12)} aria-label={mode === 'days' ? t('nextMonth') : t('nextYear')}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {mode === 'days' ? (
        <>
          <div className="grid grid-cols-7 pb-1">
            {WEEKDAYS.map((w, i) => (
              <span key={w} className={cn('py-1 text-center text-[11px] font-medium uppercase tracking-wider', i > 4 ? 'text-slate-300' : 'text-slate-400')}>{w}</span>
            ))}
          </div>
          <div ref={gridRef} role="grid" aria-label={`${MONTHS[view.m]} ${view.y}`} onKeyDown={onGridKey} className="grid grid-cols-7 gap-y-0.5">
            {cells.map(cell => {
              const selected = cell.iso === value
              const isToday = cell.iso === today
              return (
                <button
                  key={cell.iso}
                  type="button"
                  data-iso={cell.iso}
                  tabIndex={cell.iso === tabIso ? 0 : -1}
                  aria-label={formatLong(cell.iso, locale)}
                  aria-pressed={selected}
                  onClick={() => onSelect(cell.iso)}
                  className={cn(
                    'relative mx-auto h-9 w-9 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1',
                    selected ? 'bg-brand font-semibold text-white' : cell.inMonth ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-50',
                    isToday && !selected && cell.inMonth && 'font-semibold text-slate-900',
                    isToday && 'after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full',
                    isToday && (selected ? 'after:bg-white' : 'after:bg-brand'),
                  )}
                >
                  {cell.day}
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-3 gap-1 py-1">
          {MONTHS.map((name, m) => {
            const current = parseIso(value)
            const active = current?.y === view.y && current.m === m
            return (
              <button
                key={name}
                type="button"
                onClick={() => { setView({ y: view.y, m }); setMode('days') }}
                className={cn(
                  'h-11 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  active ? 'bg-brand font-semibold text-white' : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                {name}
              </button>
            )
          })}
        </div>
      )}

      {shortcuts && shortcuts.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {shortcuts.map(s => (
            <button
              key={s.label}
              type="button"
              onClick={() => onSelect(s.value)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                s.value === value ? 'border-brand bg-brand text-white' : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
