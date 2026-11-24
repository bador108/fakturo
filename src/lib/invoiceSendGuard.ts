import { checkRateLimit } from '@/lib/rateLimit'

// Ochrana ručního odesílání faktur e-mailem z info@fakturo.online. Bez ní šel endpoint
// zneužít k rozesílání spamu nebo phishingu na libovolné adresy z naší domény.
// Limity jsou nastavené tak, aby běžnou fakturaci nikdy nezastavily.
export const INVOICE_SEND_LIMITS = {
  /** Jeden účet za hodinu (všechny adresy dohromady). */
  perUserHour: 20,
  /** Jeden účet za den, tarif Free. Tím je omezený i počet různých příjemců za den. */
  perUserDayFree: 30,
  /** Jeden účet za den, placený tarif. */
  perUserDayPaid: 200,
  /** Stejný účet na stejnou adresu za hodinu (opakované odeslání omylem je v pořádku, zahlcení ne). */
  perRecipientHour: 5,
  /** Jedna adresa za den ze všech účtů dohromady (chrání příjemce před útokem z více účtů). */
  perRecipientDayAllAccounts: 100,
} as const

const EMAIL_MAX = 254
// Jedna adresa. Žádné čárky, středníky, mezery ani lomené závorky, takže nejde podstrčit víc příjemců.
const EMAIL_RE = /^[^\s@,;<>"'()[\]\\]+@[^\s@,;<>"'()[\]\\]+\.[^\s@,;<>"'()[\]\\]{2,}$/

/** Ověřená a normalizovaná adresa příjemce, nebo null. Pole adres ani jiné typy neprojdou. */
export function parseRecipientEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim()
  if (!email || email.length > EMAIL_MAX || !EMAIL_RE.test(email)) return null
  return email
}

export type SendLimitResult = 'ok' | 'limited'

/**
 * Spotřebuje limity pro jedno odeslání. Při chybě databáze vrací 'limited' (fail closed),
 * protože odeslání e-mailu je nevratné.
 */
export async function consumeInvoiceSendLimits(
  userId: string,
  recipient: string,
  paid: boolean,
  check: typeof checkRateLimit = checkRateLimit,
): Promise<SendLimitResult> {
  const address = recipient.toLowerCase()
  const checks: [string, string, number, number][] = [
    ['invoice_send_user_hour', userId, INVOICE_SEND_LIMITS.perUserHour, 60],
    ['invoice_send_user_day', userId, paid ? INVOICE_SEND_LIMITS.perUserDayPaid : INVOICE_SEND_LIMITS.perUserDayFree, 24 * 60],
    ['invoice_send_recipient_hour', `${userId}\n${address}`, INVOICE_SEND_LIMITS.perRecipientHour, 60],
    ['invoice_send_recipient_day', address, INVOICE_SEND_LIMITS.perRecipientDayAllAccounts, 24 * 60],
  ]
  for (const [bucket, key, max, minutes] of checks) {
    if (!await check(bucket, key, max, minutes)) return 'limited'
  }
  return 'ok'
}
