'use client'

import { AuthenticateWithRedirectCallback } from '@clerk/nextjs'
import { useLocalizedPath } from '@/components/auth/AuthParts'

// Sdílený návratový bod pro Google OAuth — používá ho jak /sign-in, tak /sign-up.
export default function SSOCallbackPage() {
  const localized = useLocalizedPath()
  return (
    <AuthenticateWithRedirectCallback
      signInUrl={localized('/sign-in')}
      signUpUrl={localized('/sign-up')}
      signInFallbackRedirectUrl={localized('/dashboard')}
      signUpFallbackRedirectUrl={localized('/dashboard')}
    />
  )
}
