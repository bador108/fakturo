'use client'

import type { CSSProperties, ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { useSignedIn } from '@/lib/useSignedIn'
import { trackMarketingCta } from '@/lib/analytics/product-events'

// Úvodní stránka je statická (na serveru se neví, kdo se dívá), takže se stav přihlášení řeší až
// v prohlížeči podle cookie Clerku (viz useSignedIn). Do té doby vidí návštěvník variantu pro nepřihlášené.

// Odezva tlačítek je v globals.css (.fk-btn): najetí ztmaví barvu, stisk zmenší o 2 %, bez zvedání.
const PRIMARY = 'fk-btn fk-btn-primary'
const SECONDARY = 'fk-btn fk-btn-secondary'

export function AuthLink({ style, signedOutLabel, signedInLabel }: { style: CSSProperties; signedOutLabel: ReactNode; signedInLabel: ReactNode }) {
  const isSignedIn = useSignedIn()
  const locale = useLocale()

  return (
    <Link href={isSignedIn ? '/dashboard' : '/sign-up'} onClick={() => trackMarketingCta(isSignedIn ? 'dashboard' : 'sign_up', 'footer', { locale })} className={PRIMARY} style={style}>
      {isSignedIn ? signedInLabel : signedOutLabel}
    </Link>
  )
}

export function HeroAuthLinks({ primaryStyle, secondaryStyle, generatorLabel, accountLabel, dashboardLabel }: {
  primaryStyle: CSSProperties
  secondaryStyle: CSSProperties
  generatorLabel: string
  accountLabel: string
  dashboardLabel: string
}) {
  const isSignedIn = useSignedIn()
  const locale = useLocale()
  return (
    <>
      <Link href={isSignedIn ? '/dashboard' : '/generator'} onClick={() => trackMarketingCta(isSignedIn ? 'dashboard' : 'generator', 'hero', { locale })} className={PRIMARY} style={primaryStyle}>
        {isSignedIn ? dashboardLabel : generatorLabel}
      </Link>
      <Link href={isSignedIn ? '/generator' : '/sign-up'} onClick={() => trackMarketingCta(isSignedIn ? 'generator' : 'sign_up', 'hero', { locale })} className={SECONDARY} style={secondaryStyle}>
        {isSignedIn ? generatorLabel : accountLabel}
      </Link>
    </>
  )
}
