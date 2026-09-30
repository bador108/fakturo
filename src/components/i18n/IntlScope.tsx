import type { ReactNode } from 'react'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { pick, type Messages } from '@/i18n/messages'

// Vždy potřebné všude (lišta cookies, výběr země, společná tlačítka).
const SHARED = ['common', 'country', 'consent'] as const

// Pošle klientským komponentám jen překlady, které daná část webu opravdu používá.
export async function IntlScope({ namespaces, children }: { namespaces: readonly (keyof Messages)[]; children: ReactNode }) {
  const messages = (await getMessages()) as Messages
  return <NextIntlClientProvider messages={pick(messages, [...SHARED, ...namespaces])}>{children}</NextIntlClientProvider>
}
