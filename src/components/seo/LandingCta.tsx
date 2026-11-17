'use client'

import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { localizedPath } from '@/i18n/seo'
import { trackMarketingCta } from '@/lib/analytics/product-events'
import type { LandingLocale } from '@/lib/seo/landing-routes'

export function LandingCta({ destination, locale, children, style, className }: {
  destination: 'generator' | 'sign_up'
  locale: LandingLocale
  children: ReactNode
  style?: CSSProperties
  className?: string
}) {
  return (
    <Link
      href={localizedPath(locale, destination === 'generator' ? '/faktura-online-zdarma' : '/sign-up')}
      onClick={() => trackMarketingCta(destination, 'landing', { locale })}
      style={style}
      className={className}
    >
      {children}
    </Link>
  )
}
