'use client'

import { useTranslations } from 'next-intl'
import { dayOptionLabel, reminderLabel, type ReminderT } from '@/lib/reminderConfig'

// Popisky upomínek v jazyce stránky (volby dnů, „1. upomínka — mile“).
export function useReminderLabels() {
  const t = useTranslations('reminders') as unknown as ReminderT
  return {
    t,
    dayOptionLabel: (d: number) => dayOptionLabel(t, d),
    reminderLabel: (ordinal: number) => reminderLabel(t, ordinal),
  }
}
