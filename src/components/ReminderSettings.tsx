'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ReminderTonePicker } from '@/components/ReminderTonePicker'
import type { ReminderTone } from '@/types'
import { REMINDER_DAY_OPTIONS, sortReminderDays } from '@/lib/reminderConfig'
import { useReminderLabels } from '@/components/reminders/useReminderLabels'

interface Props {
  initialDays: number[]
  initialTone: ReminderTone
  senderName: string
}

export function ReminderSettings({ initialDays, initialTone, senderName }: Props) {
  const t = useTranslations('settings')
  const { t: tr, dayOptionLabel } = useReminderLabels()
  const [days, setDays] = useState<number[]>(initialDays)
  const [tone, setTone] = useState<ReminderTone>(initialTone)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<'saved' | 'error' | null>(null)

  function toggle(val: number) {
    setDays(d => (d.includes(val) ? d.filter(x => x !== val) : [...d, val]))
    setStatus(null)
  }

  async function save() {
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch('/api/settings/reminders', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reminder_days: sortReminderDays(days), reminder_tone: tone }),
      })
      setStatus(res.ok ? 'saved' : 'error')
    } catch {
      setStatus('error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-slate-700 mb-2">{tr('toneGroup')}</p>
        <ReminderTonePicker value={tone} onChange={v => { setTone(v); setStatus(null) }} senderName={senderName} />
      </div>

      <div>
        <p className="text-sm font-medium text-slate-700 mb-1">{t('remindersWhen')}</p>
        <div className="space-y-0.5">
          {REMINDER_DAY_OPTIONS.map(d => (
            <label key={d} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer">
              <input
                type="checkbox"
                checked={days.includes(d)}
                onChange={() => toggle(d)}
                className="rounded border-slate-300 text-brand focus:ring-brand"
              />
              <span className="text-sm text-slate-700">{dayOptionLabel(d)}</span>
              {d < 0 && <span className="text-xs text-red-500 ml-auto">{t('remindersAfterDue')}</span>}
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {t('remindersNote')}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={save} loading={saving}>{t('saveSettings')}</Button>
        {status === 'saved' && <span className="text-sm text-emerald-600 flex items-center gap-1"><Check className="h-3.5 w-3.5" />{t('saved')}</span>}
        {status === 'error' && <span className="text-sm text-red-500">{t('saveFailed')}</span>}
      </div>
    </div>
  )
}
