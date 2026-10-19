'use client'

import { useEffect, useRef, useState } from 'react'
import { useClerk } from '@clerk/nextjs'
import { useLocale, useTranslations } from 'next-intl'
import { authReturnHref } from '@/lib/auth/return-to'
import { useAuthReturnTo } from '@/components/auth/useAuthReturnTo'
import { useClerkErrorMessage, useLocalizedPath } from '@/components/auth/AuthParts'
import { trackSignUpCompleted } from '@/lib/analytics/product-events'
import type { Locale } from '@/lib/countries'

// Shared Google callback. Use Clerk's supported custom navigation so completed
// sign-up measurement finishes after activation and before the full-page redirect.
export default function SSOCallbackPage() {
  const localized = useLocalizedPath()
  const returnTo = useAuthReturnTo()
  const clerk = useClerk()
  const locale = useLocale() as Locale
  const t = useTranslations('auth')
  const errorMessage = useClerkErrorMessage()
  const started = useRef(false)
  const completedUser = useRef<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!returnTo || !clerk.loaded || started.current) return
    started.current = true
    const capture = () => {
      const signUp = clerk.client?.signUp
      if (signUp?.status === 'complete' && signUp.createdUserId) completedUser.current = signUp.createdUserId
    }
    capture()
    const unsubscribe = clerk.addListener(capture)
    void clerk.handleRedirectCallback({
      signInUrl: localized(authReturnHref('/sign-in', returnTo)),
      signUpUrl: localized(authReturnHref('/sign-up', returnTo)),
      signInFallbackRedirectUrl: localized(returnTo),
      signUpFallbackRedirectUrl: localized(returnTo),
      signInForceRedirectUrl: returnTo !== '/dashboard' ? localized(returnTo) : undefined,
      signUpForceRedirectUrl: returnTo !== '/dashboard' ? localized(returnTo) : undefined,
    }, async to => {
      capture()
      if (completedUser.current && clerk.session?.user.id === completedUser.current) {
        await trackSignUpCompleted(completedUser.current, { method: 'google', locale })
      }
      window.location.assign(to)
    }).catch(cause => { setError(errorMessage(cause)) }).finally(unsubscribe)
    // Clerk invokes this once per OAuth return; effect cleanup must not cancel its
    // navigation while React strict effects verify the component lifecycle.
  }, [clerk, clerk.loaded, errorMessage, locale, localized, returnTo])
  return error ? <div role="alert" className="p-6 text-center text-sm text-red-600"><p>{error}</p><a className="mt-3 inline-block underline" href={localized(authReturnHref('/sign-in', returnTo ?? '/dashboard'))}>{t('backToSignIn')}</a></div> : null
}
