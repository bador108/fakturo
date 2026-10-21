'use client'

import { useState, useEffect, useRef, type FormEvent } from 'react'
import { useSignUp } from '@clerk/nextjs/legacy'
import { useAuth, useClerk } from '@clerk/nextjs'
import { useLocale, useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { authReturnHref } from '@/lib/auth/return-to'
import { useAuthReturnTo } from '@/components/auth/useAuthReturnTo'
import { trackSignUpCompleted } from '@/lib/analytics/product-events'
import type { Locale } from '@/lib/countries'
import {
  AuthHeading, AuthShell, CodeInput, FieldLabel, GoogleButton, PasswordInput, SubmitButton, inputClass, useClerkErrorMessage, useLocalizedPath,
} from '@/components/auth/AuthParts'

// Clerkův JS klient si na custom doméně občas nestihne správně dotáhnout skript
// (viditelné jako 400/422 na clerk.<domena>/npm/... v konzoli) přesně ve chvíli, kdy
// má potvrdit dokončení sign-upu — účet/session se přitom na serveru VYTVOŘÍ, jen se
// to nepropíše do UI a zůstane viset generická "No sign up attempt was found" chyba.
// Obyčejný refresh stránku spraví (Clerk si při startu přečte reálnou session cookie),
// takže to samý zkusíme automaticky, ať uživatel nekouká na chybu u hotový registrace.
function looksLikeStaleClientError(message: string): boolean {
  return message.includes('No sign up attempt was found') || message.includes('unable to complete a')
}

export default function SignUpPage() {
  const t = useTranslations('auth')
  const locale = useLocale() as Locale
  const { isLoaded, signUp, setActive } = useSignUp()
  const { isSignedIn } = useAuth()
  const clerk = useClerk()
  const router = useRouter()
  const localized = useLocalizedPath()
  const returnTo = useAuthReturnTo()

  const errMsg = useClerkErrorMessage()
  const finishing = useRef(false)

  useEffect(() => {
    if (isSignedIn && returnTo && !finishing.current) router.replace(returnTo)
  }, [isSignedIn, returnTo, router])

  const [pendingVerification, setPendingVerification] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (isLoaded && signUp.status === 'missing_requirements' && signUp.unverifiedFields.includes('email_address') && signUp.emailAddress) {
      setEmail(signUp.emailAddress)
      setPendingVerification(true)
    }
  }, [isLoaded, signUp])

  async function handleGoogle() {
    setError(null)
    setGoogleLoading(true)
    try {
      if (window.fakturoDesktop) {
        await window.fakturoDesktop.signIn()
        setGoogleLoading(false)
        return
      }
      await clerk.client.signUp.authenticateWithRedirect({
        strategy: 'oauth_google',
        redirectUrl: localized(authReturnHref('/sign-in/sso-callback', returnTo ?? '/dashboard')),
        redirectUrlComplete: localized(returnTo ?? '/dashboard'),
        oidcPrompt: 'select_account',
      })
    } catch (err) {
      console.error('Google sign-up failed:', err)
      setError(errMsg(err))
      setGoogleLoading(false)
    }
  }

  function handleFailure(err: unknown) {
    // Rozpoznává se podle původní anglické hlášky Clerku, ne podle přeložené
    const raw = err as { errors?: { message?: string; longMessage?: string }[]; message?: string }
    const original = raw?.errors?.[0]?.longMessage ?? raw?.errors?.[0]?.message ?? raw?.message ?? ''
    if (looksLikeStaleClientError(original)) {
      setNotice(t('finishing'))
      window.setTimeout(() => window.location.reload(), 1200)
    } else {
      setError(errMsg(err))
    }
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault()
    if (!isLoaded) return
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      await signUp.create({ emailAddress: email, password })
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' })
      setPendingVerification(true)
    } catch (err) {
      console.error('Sign-up failed:', err)
      handleFailure(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault()
    if (!isLoaded) return
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      finishing.current = true
      const result = await signUp.attemptEmailAddressVerification({ code })
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId })
        if (result.createdUserId) await trackSignUpCompleted(result.createdUserId, { method: 'email', locale })
        router.push(returnTo ?? '/dashboard')
      } else {
        setError(t('verifyCheckCode'))
      }
    } catch (err) {
      console.error('Verification failed:', err)
      handleFailure(err)
    } finally {
      finishing.current = false
      setLoading(false)
    }
  }

  const messages = (
    <>
      {error && <p className="text-xs text-red-500">{error}</p>}
      {notice && <p className="text-xs text-emerald-600">{notice}</p>}
    </>
  )
  const legalLink = 'text-slate-600 underline underline-offset-2 hover:text-slate-900'

  return (
    <AuthShell>
      {!pendingVerification ? (
        <>
          <AuthHeading title={t('signUpHeading')} subtitle={t('signUpSubtitle')} />
          <GoogleButton onClick={handleGoogle} loading={googleLoading} />
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <FieldLabel>{t('email')}</FieldLabel>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>{t('password')}</FieldLabel>
              <PasswordInput value={password} onChange={setPassword} autoComplete="new-password" minLength={8} placeholder={t('passwordPlaceholder')} />
            </div>
            {messages}
            <div id="clerk-captcha" data-cl-theme="light" />
            <SubmitButton loading={loading}>{t('signUp')}</SubmitButton>
          </form>
          {/* Platí pro registraci e-mailem i přes Google. */}
          <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
            {t.rich('consent', {
              terms: chunks => <Link href="/obchodni-podminky" className={legalLink}>{chunks}</Link>,
              privacy: chunks => <Link href="/gdpr" className={legalLink}>{chunks}</Link>,
            })}
          </p>
          <p className="text-center text-sm text-slate-400 mt-6">
            {t('haveAccount')}{' '}
            <Link href={authReturnHref('/sign-in', returnTo ?? '/dashboard')} className="text-slate-900 hover:underline font-medium">
              {t('signInLink')}
            </Link>
          </p>
        </>
      ) : (
        <>
          <AuthHeading title={t('verifyEmail')} subtitle={t('codeSent', { email })} />
          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <FieldLabel>{t('code')}</FieldLabel>
              <CodeInput value={code} onChange={setCode} />
            </div>
            {messages}
            <SubmitButton loading={loading}>{t('confirm')}</SubmitButton>
            <button type="button" onClick={() => { setPendingVerification(false); setError(null) }} className="w-full text-center text-sm text-slate-500 hover:text-slate-900">
              {t('back')}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  )
}
