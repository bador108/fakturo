import type { ReactNode } from 'react'
import { getLocale, getMessages } from 'next-intl/server'
import { pick, type Messages } from '@/i18n/messages'
import { ClientIntlProvider } from './ClientIntlProvider'

// Vždy potřebné všude (lišta cookies, výběr země, společná tlačítka).
const SHARED = ['common', 'country', 'consent'] as const

// Pošle klientským komponentám jen překlady, které daná část webu opravdu používá.
export async function IntlScope({ namespaces, children }: { namespaces: readonly (keyof Messages)[]; children: ReactNode }) {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()])
  return <ClientIntlProvider locale={locale} messages={pick(messages as Messages, [...SHARED, ...namespaces])}>{children}</ClientIntlProvider>
}
