'use client'

import { useState, useEffect, type FormEvent } from 'react'
import { useSignIn, useAuth, useClerk } from '@clerk/nextjs'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { authReturnHref } from '@/lib/auth/return-to'
import { useAuthReturnTo } from '@/components/auth/useAuthReturnTo'
import {
  AuthHeading, AuthShell, CodeInput, FieldLabel, GoogleButton, PasswordInput, SubmitButton, inputClass, useClerkErrorMessage, useLocalizedPath,
} from '@/components/auth/AuthParts'

type Mode = 'sign-in' | 'forgot-request' | 'forgot-verify' | '2fa-email' | '2fa-unsupported'

export default function SignInPage() {
  const t = useTranslations('auth')
  const { signIn } = useSignIn()
  const { isSignedIn } = useAuth()
  const clerk = useClerk()
  const router = useRouter()
  const localized = useLocalizedPath()
  const returnTo = useAuthReturnTo()

  const clerkMessage = useClerkErrorMessage()
  const errMsg = (error: unknown): string | null => (error ? clerkMessage(error) : null)

  useEffect(() => {
    if (isSignedIn && returnTo) router.replace(returnTo)
  }, [isSignedIn, returnTo, router])

  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const backToSignIn = () => { setMode('sign-in'); setError(null) }

  async function handleGoogle() {
    setError(null)
    setGoogleLoading(true)
    try {
      if (window.fakturoDesktop) {
        await window.fakturoDesktop.signIn()
        setGoogleLoading(false)
        return
      }
      // Klasická (stabilní, dobře zdokumentovaná) Clerk metoda místo novějšího
      // signIn.sso() z Future API, kde redirectUrl/redirectCallbackUrl chování
      // bylo nespolehlivé (viz commit historie).
      await clerk.client.signIn.authenticateWithRedirect({
        strategy: 'oauth_google',
        redirectUrl: localized(authReturnHref('/sign-in/sso-callback', returnTo ?? '/dashboard')),
        redirectUrlComplete: localized(returnTo ?? '/dashboard'),
        oidcPrompt: 'select_account',
      })
      // Úspěch = stránka se přesměruje na Google, loading zůstává dokud se to nestane.
    } catch (err) {
      console.error('Google sign-in failed:', err)
      setError(errMsg(err as { message?: string }))
      setGoogleLoading(false)
    }
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Vyčistit případný zaseklý předchozí pokus (stará needs_second_factor/needs_client_trust
      // apod. hodnota přetrvávající v Clerk klientovi) před startem nového.
      await signIn.reset()
      const { error: err } = await signIn.password({ password, identifier: email })
      if (err) {
        setError(errMsg(err))
        return
      }
      if (signIn.status === 'complete') {
        await signIn.finalize()
        router.push(returnTo ?? '/dashboard')
      } else if (signIn.status === 'needs_second_factor') {
        const factors = signIn.supportedSecondFactors ?? []
        if (factors.some(f => f.strategy === 'email_code')) {
          const { error: sendErr } = await signIn.mfa.sendEmailCode()
          if (sendErr) {
            setError(errMsg(sendErr))
          } else {
            setMode('2fa-email')
          }
        } else {
          console.error('2FA required but no supported strategy handled yet:', factors)
          setMode('2fa-unsupported')
        }
      } else {
        console.error('Sign-in needs an unhandled next step. Full status:', signIn.status, signIn)
        setError(t('unsupportedStep', { status: String(signIn.status) }))
      }
    } catch (err) {
      setError(errMsg(err as { message?: string }))
    } finally {
      setLoading(false)
    }
  }

  async function handle2faVerify(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { error: verifyErr } = await signIn.mfa.verifyEmailCode({ code })
      if (verifyErr) {
        setError(errMsg(verifyErr))
        return
      }
      if (signIn.status === 'complete') {
        await signIn.finalize()
        router.push(returnTo ?? '/dashboard')
      } else {
        setError(t('verifyFailed'))
      }
    } catch (err) {
      setError(errMsg(err as { message?: string }))
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotRequest(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { error: createErr } = await signIn.create({ identifier: email })
      if (createErr) {
        setError(errMsg(createErr))
        return
      }
      const { error: sendErr } = await signIn.resetPasswordEmailCode.sendCode()
      if (sendErr) {
        setError(errMsg(sendErr))
        return
      }
      setMode('forgot-verify')
    } catch (err) {
      setError(errMsg(err as { message?: string }))
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotVerify(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { error: verifyErr } = await signIn.resetPasswordEmailCode.verifyCode({ code })
      if (verifyErr) {
        setError(errMsg(verifyErr))
        return
      }
      const { error: submitErr } = await signIn.resetPasswordEmailCode.submitPassword({ password: newPassword })
      if (submitErr) {
        setError(errMsg(submitErr))
        return
      }
      if (signIn.status === 'complete') {
        await signIn.finalize()
        router.push(returnTo ?? '/dashboard')
      } else {
        setError(t('resetFailed'))
      }
    } catch (err) {
      setError(errMsg(err as { message?: string }))
    } finally {
      setLoading(false)
    }
  }

  const errorLine = error && <p className="text-xs text-red-500">{error}</p>
  const backButton = (
    <button type="button" onClick={backToSignIn} className="w-full text-center text-sm text-slate-500 hover:text-slate-900">
      {t('backToSignIn')}
    </button>
  )

  return (
    <AuthShell>
      {mode === 'sign-in' && (
        <>
          <AuthHeading title={t('welcomeBack')} subtitle={t('signInSubtitle')} />
          <GoogleButton onClick={handleGoogle} loading={googleLoading} />
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <FieldLabel>{t('identifier')}</FieldLabel>
              <input
                type="text"
                required
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                className={inputClass}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-600">{t('password')}</label>
                <button type="button" onClick={() => { setMode('forgot-request'); setError(null) }} className="text-xs text-slate-500 hover:text-slate-900 hover:underline">
                  {t('forgot')}
                </button>
              </div>
              <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
            </div>
            {errorLine}
            <SubmitButton loading={loading}>{t('signIn')}</SubmitButton>
          </form>
          <p className="text-center text-sm text-slate-400 mt-6">
            {t('noAccount')}{' '}
            <Link href={authReturnHref('/sign-up', returnTo ?? '/dashboard')} className="text-slate-900 hover:underline font-medium">
              {t('signUpFree')}
            </Link>
          </p>
        </>
      )}

      {mode === 'forgot-request' && (
        <>
          <AuthHeading title={t('resetTitle')} subtitle={t('resetSubtitle')} />
          <form onSubmit={handleForgotRequest} className="space-y-4">
            <div>
              <FieldLabel>{t('email')}</FieldLabel>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                className={inputClass}
              />
            </div>
            {errorLine}
            <SubmitButton loading={loading}>{t('sendCode')}</SubmitButton>
            {backButton}
          </form>
        </>
      )}

      {mode === 'forgot-verify' && (
        <>
          <AuthHeading title={t('newPasswordTitle')} subtitle={t('codeSent', { email })} />
          <form onSubmit={handleForgotVerify} className="space-y-4">
            <div>
              <FieldLabel>{t('code')}</FieldLabel>
              <CodeInput value={code} onChange={setCode} />
            </div>
            <div>
              <FieldLabel>{t('newPassword')}</FieldLabel>
              <PasswordInput value={newPassword} onChange={setNewPassword} autoComplete="new-password" minLength={8} />
            </div>
            {errorLine}
            <SubmitButton loading={loading}>{t('setPassword')}</SubmitButton>
          </form>
        </>
      )}

      {mode === '2fa-email' && (
        <>
          <AuthHeading title={t('twoFactor')} subtitle={t('codeSent', { email })} />
          <form onSubmit={handle2faVerify} className="space-y-4">
            <div>
              <FieldLabel>{t('code')}</FieldLabel>
              <CodeInput value={code} onChange={setCode} autoFocus />
            </div>
            {errorLine}
            <SubmitButton loading={loading}>{t('verifyAndSignIn')}</SubmitButton>
            {backButton}
          </form>
        </>
      )}

      {mode === '2fa-unsupported' && (
        <div className="text-center space-y-3">
          <h1 className="text-2xl font-semibold text-slate-900">{t('twoFactor')}</h1>
          <p className="text-sm text-slate-500">{t('twoFactorUnsupported')}</p>
          <button type="button" onClick={backToSignIn} className="text-sm text-brand hover:underline">
            {t('backToSignIn')}
          </button>
        </div>
      )}
    </AuthShell>
  )
}
