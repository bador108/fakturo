'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import {
  applyCursorPreference,
  loadCursorPreference,
  saveCursorPreference,
  CURSOR_DEFAULT_COLOR,
  CURSOR_DEFAULT_SIZE,
  CURSOR_MIN_SIZE,
  CURSOR_MAX_SIZE,
  type CursorColor,
} from '@/lib/cursor'

export function CursorSettings() {
  const t = useTranslations('cursor')
  const [enabled, setEnabled] = useState(false)
  const [color, setColor] = useState<CursorColor>(CURSOR_DEFAULT_COLOR)
  const [size, setSize] = useState(CURSOR_DEFAULT_SIZE)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const pref = loadCursorPreference()
    setEnabled(pref.enabled)
    setColor(pref.color)
    setSize(pref.size)
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    applyCursorPreference(enabled, color, size)
    saveCursorPreference(enabled, color, size)
  }, [enabled, color, size, ready])

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-900">{t('enabled')}</p>
          <p className="mt-0.5 text-sm text-slate-500">{t('enabledHint')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={t('enabled')}
          onClick={() => setEnabled(v => !v)}
          className={cn(
            'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 active:scale-[0.98]',
            enabled ? 'bg-brand' : 'bg-slate-200',
          )}
        >
          <span
            className={cn(
              'inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out',
              enabled ? 'translate-x-[22px]' : 'translate-x-0.5',
            )}
          />
        </button>
      </div>

      {enabled && (
        <div className="space-y-5 border-t border-slate-100 pt-5">
          <p className="text-sm text-slate-500">{t('hint')}</p>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">{t('color')}</p>
            <div className="flex gap-2">
              {(['dark', 'light'] as const).map(value => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setColor(value)}
                  className={`px-3.5 py-1.5 rounded-lg text-sm font-medium border transition ${
                    color === value
                      ? 'bg-brand text-white border-brand'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {t(value)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium text-slate-600">{t('size')}</p>
              <span className="text-xs text-slate-400">{size}px</span>
            </div>
            <input
              type="range"
              min={CURSOR_MIN_SIZE}
              max={CURSOR_MAX_SIZE}
              step={2}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full accent-brand"
            />
          </div>
        </div>
      )}
    </div>
  )
}
