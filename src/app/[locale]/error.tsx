'use client'

import { useLocale } from 'next-intl'
import { ErrorRecovery } from '@/components/ErrorRecovery'
import type { Locale } from '@/lib/countries'

export default function LocaleError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = useLocale() as Locale
  return <ErrorRecovery reset={reset} locale={locale} />
}
