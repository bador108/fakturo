'use client'

import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent, type ReactNode } from 'react'
import { Reorder, useDragControls } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { GripVertical, Minus, Plus, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface EditorWidget {
  id: string
  title: string
  desc: string
  icon: ComponentType<{ className?: string }>
  colorizable: boolean
}

interface Props {
  active: EditorWidget[]
  available: EditorWidget[]
  colors: Record<string, string>
  onReorder: (ids: string[]) => void
  onAdd: (id: string) => void
  onRemove: (id: string) => void
  onColorChange: (id: string, color: string) => void
  onReset: () => void
  onDone: () => void
}

// Úprava přehledu na telefonu po vzoru Apple Health / iOS widgetů: místo přetahování karet
// v mřížce jeden seznam, pořadí se mění úchytem, přidává a odebírá se klepnutím.
export function MobileLayoutEditor({ active, available, colors, onReorder, onAdd, onRemove, onColorChange, onReset, onDone }: Props) {
  const t = useTranslations('dashboard')
  const ids = active.map(w => w.id)

  function move(id: string, dir: -1 | 1) {
    const from = ids.indexOf(id)
    const to = from + dir
    if (from < 0 || to < 0 || to >= ids.length) return
    const next = [...ids]
    next.splice(to, 0, next.splice(from, 1)[0])
    onReorder(next)
  }

  return (
    <div className="pb-28">
      <p className="mb-5 px-1 text-sm leading-relaxed text-slate-500">
        {t('mobileHint')}
      </p>

      <SectionLabel count={active.length}>{t('onDashboard')}</SectionLabel>
      {active.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-400">
          {t('emptyDashboard')}
        </p>
      ) : (
        <Reorder.Group axis="y" values={ids} onReorder={onReorder} className="divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white shadow-sm">
          {active.map(w => (
            <ActiveRow
              key={w.id}
              widget={w}
              color={colors[w.id]}
              onMove={dir => move(w.id, dir)}
              onRemove={() => onRemove(w.id)}
              onColorChange={c => onColorChange(w.id, c)}
            />
          ))}
        </Reorder.Group>
      )}

      {available.length > 0 && (
        <div className="mt-8">
          <SectionLabel>{t('addToDashboard')}</SectionLabel>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            {available.map(w => {
              const Icon = w.icon
              return (
                <li key={w.id}>
                  <button type="button" onClick={() => onAdd(w.id)} className="flex w-full items-center gap-3 py-2 pl-2 pr-4 text-left transition-colors active:bg-slate-50">
                    <span className="grid h-11 w-11 shrink-0 place-items-center">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-white"><Plus className="h-3.5 w-3.5" strokeWidth={2.5} /></span>
                    </span>
                    <WidgetLabel icon={<Icon className="h-4 w-4" />} title={w.title} desc={w.desc} />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <ResetButton onReset={onReset} />

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 px-4 pt-3 backdrop-blur pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onDone} className="h-12 w-full rounded-2xl bg-brand text-[15px] font-semibold text-white transition-transform active:scale-[0.98]">
          {t('done')}
        </button>
      </div>
    </div>
  )
}

function ActiveRow({ widget, color, onMove, onRemove, onColorChange }: {
  widget: EditorWidget
  color?: string
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
  onColorChange: (color: string) => void
}) {
  const t = useTranslations('dashboard')
  const controls = useDragControls()
  const handle = useRef<HTMLButtonElement>(null)
  const [dragging, setDragging] = useState(false)
  const Icon = widget.icon

  // Klávesnice / čtečka: šipky na úchytu posouvají widget, fokus zůstane na něm i po přeskládání.
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    onMove(e.key === 'ArrowUp' ? -1 : 1)
    requestAnimationFrame(() => handle.current?.focus())
  }

  return (
    <Reorder.Item
      value={widget.id}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => { setDragging(true); navigator.vibrate?.(8) }}
      onDragEnd={() => setDragging(false)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      whileDrag={{ scale: 1.03, boxShadow: '0 14px 36px rgba(15, 23, 42, 0.16)' }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className={cn('relative flex items-center gap-1 bg-white py-1.5 pl-2 pr-1 first:rounded-t-2xl last:rounded-b-2xl', dragging && 'rounded-2xl')}
    >
      <button type="button" onClick={onRemove} aria-label={t('removeNamed', { name: widget.title })} className="group grid h-11 w-11 shrink-0 place-items-center">
        <span className="grid h-6 w-6 place-items-center rounded-full border border-slate-200 text-slate-500 transition group-active:scale-90 group-active:border-red-200 group-active:bg-red-50 group-active:text-red-600">
          <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
        </span>
      </button>
      <WidgetLabel icon={<Icon className="h-4 w-4" />} tint={widget.colorizable ? color : undefined} title={widget.title} desc={widget.desc} />
      {widget.colorizable && (
        <label className="relative grid h-11 w-10 shrink-0 cursor-pointer place-items-center" aria-label={t('colorNamed', { name: widget.title })}>
          <span className="h-5 w-5 rounded-full ring-1 ring-black/10 ring-offset-2" style={{ backgroundColor: color ?? '#16a34a' }} />
          <input type="color" value={color ?? '#16a34a'} onChange={e => onColorChange(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
      )}
      <button
        ref={handle}
        type="button"
        aria-label={t('moveNamed', { name: widget.title })}
        onPointerDown={e => controls.start(e)}
        onKeyDown={onKeyDown}
        className="grid h-11 w-11 shrink-0 cursor-grab touch-none place-items-center text-slate-300 transition-colors active:cursor-grabbing active:text-slate-600"
      >
        <GripVertical className="h-5 w-5" />
      </button>
    </Reorder.Item>
  )
}

function WidgetLabel({ icon, tint, title, desc }: { icon: ReactNode; tint?: string; title: string; desc: string }) {
  return (
    <>
      <span className="mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-50" style={{ color: tint ?? '#64748b' }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-900">{title}</span>
        <span className="block truncate text-xs text-slate-400">{desc}</span>
      </span>
    </>
  )
}

function SectionLabel({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h2 className="mb-2 flex items-baseline gap-2 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
      {children}
      {count !== undefined && <span className="tabular-nums text-slate-300">{count}</span>}
    </h2>
  )
}

// Výchozí rozložení přepíše i počítač, proto dvě klepnutí.
function ResetButton({ onReset }: { onReset: () => void }) {
  const t = useTranslations('dashboard')
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 3500)
    return () => clearTimeout(t)
  }, [armed])

  return (
    <button
      type="button"
      onClick={() => { if (armed) { onReset(); setArmed(false) } else setArmed(true) }}
      className={cn('mx-auto mt-6 flex h-11 items-center gap-2 px-4 text-sm transition-colors', armed ? 'font-medium text-red-600' : 'text-slate-400')}
    >
      <RotateCcw className="h-3.5 w-3.5" />
      {armed ? t('resetArmed') : t('resetLayout')}
    </button>
  )
}
