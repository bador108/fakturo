'use client'

import type { ComponentProps } from 'react'
import { NextIntlClientProvider } from 'next-intl'

type Props = ComponentProps<typeof NextIntlClientProvider> & { locale: string }

// A shared client entry keeps translation references separate from auth layouts.
// Server callers pass the locale explicitly; nested providers inherit other config.
export function ClientIntlProvider(props: Props) {
  return <NextIntlClientProvider {...props} />
}
