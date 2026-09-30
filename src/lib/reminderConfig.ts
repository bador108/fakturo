import type { ReminderTone } from '@/types'

// Sdílené nastavení a texty upomínek — cron (lib/reminders.ts), Nastavení i časová osa na faktuře,
// takže klient dostane přesně ten text, který uživatel vidí v náhledu.
// Tón volí uživatel; pořadí upomínky po splatnosti (1.–3.) přitvrzuje, ale zůstává slušné.

// Názvy a popisy tónů jsou v překladech reminders.tones.<tón>.
export const REMINDER_TONES: ReminderTone[] = ['pratelsky', 'vecny', 'formalni']

export const DEFAULT_REMINDER_TONE: ReminderTone = 'vecny'

export function isReminderTone(v: unknown): v is ReminderTone {
  return v === 'pratelsky' || v === 'vecny' || v === 'formalni'
}

// Dny se ukládají se znaménkem: kladné = dní PŘED splatností, záporné = dní PO splatnosti
export const REMINDER_DAYS_BEFORE = [1, 3, 7, 14]
export const REMINDER_DAYS_AFTER = [-1, -3, -7, -14, -30]
export const REMINDER_DAY_OPTIONS = [...REMINDER_DAYS_BEFORE, ...REMINDER_DAYS_AFTER]

// 3 dny před splatností + 1., 2. a 3. upomínka 3, 7 a 14 dní po ní
export const DEFAULT_REMINDER_DAYS = [3, -3, -7, -14]

/** Seřadí dny chronologicky (od nejdřívější připomínky před splatností). */
export function sortReminderDays(days: number[]): number[] {
  return Array.from(new Set(days)).sort((a, b) => b - a)
}

// Překladová funkce jmenného prostoru „reminders“ — na serveru z getTranslations, v prohlížeči z useTranslations.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ReminderT = (key: any, values?: any) => string

/** „3 dny“ / „3 days“ podle jazyka */
export function daysLabel(t: ReminderT, n: number): string {
  return t('days', { n: Math.abs(n) })
}

export function dayOptionLabel(t: ReminderT, d: number): string {
  return t(d > 0 ? 'beforeDue' : 'afterDue', { days: daysLabel(t, d) })
}

/** „1. upomínka — mile“; ordinal 0 = připomínka před splatností */
export function reminderLabel(t: ReminderT, ordinal: number): string {
  if (ordinal <= 0) return t('labelBefore')
  return t('labelOrdinal', { ordinal, level: t(`level${Math.min(ordinal, 3)}`) })
}

interface ReminderInput {
  tone: ReminderTone
  /** 0 = před splatností, 1+ = kolikátá upomínka po splatnosti (texty od 3. dál zůstávají důrazné) */
  ordinal: number
  /** počet dní do splatnosti (ordinal 0) nebo po splatnosti (1+) */
  days: number
  invoiceNumber: string
  senderName: string
}

export interface ReminderCopy {
  subject: string
  greeting: string
  text: string
}

/** Předmět a text upomínky v jazyce překladové funkce (prostý text; po oslovení s čárkou pokračuje dopis malým písmenem). */
export function buildReminder(t: ReminderT, { tone, ordinal, days, invoiceNumber, senderName }: ReminderInput): ReminderCopy {
  const d = daysLabel(t, days)
  const f = t('invoiceRef', { number: invoiceNumber, sender: senderName })
  const greeting = t(tone === 'formalni' ? 'greetingFormal' : 'greeting')

  if (ordinal <= 0) {
    return { subject: t('subjectBefore', { number: invoiceNumber, days: d }), greeting, text: t(`texts.${tone}.before`, { f, d }) }
  }

  const text = t(`texts.${tone}.o${Math.min(ordinal, 3)}`, { f, d })
  const subject = ordinal === 1
    ? t('subjectFirst', { number: invoiceNumber, days: d })
    : t('subjectNth', { ordinal, number: invoiceNumber, days: d })
  return { subject, greeting, text }
}
