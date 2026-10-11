'use client'

import { useState, type ReactNode } from 'react'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Link, getPathname } from '@/i18n/navigation'
import type { Locale } from '@/lib/countries'

// Společné části přihlášení a registrace (vlastní formuláře nad Clerkem).

export const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition'

// Absolutní cesty pro Clerk (návrat z Googlu) musí mít jazykový prefix — Clerk o jazycích neví.
export function useLocalizedPath() {
  const locale = useLocale() as Locale
  return (href: string) => getPathname({ href, locale })
}

type ClerkErr = { code?: string; message?: string; longMessage?: string }

// Hlášky Clerku chodí anglicky. Známé kódy chyb přeložíme, jinak obecná hláška v jazyce stránky
// (anglický text Clerku jen na anglické verzi).
export function useClerkErrorMessage() {
  const t = useTranslations('auth')
  const locale = useLocale()
  return (err: unknown): string => {
    const e = err as (ClerkErr & { errors?: ClerkErr[] }) | null
    const first = e?.errors?.[0] ?? e
    const key = `clerkErrors.${first?.code}` as never
    if (first?.code && t.has(key)) return t(key)
    if (locale === 'en') return first?.longMessage ?? first?.message ?? t('genericError')
    return t('genericError')
  }
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46c-.28 1.5-1.13 2.78-2.4 3.63v3.02h3.89c2.28-2.1 3.57-5.2 3.57-8.84z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.89-3.02c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11C3.24 21.3 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.27a7.2 7.2 0 010-4.54V6.62H1.26a12 12 0 000 10.76z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0 7.3 0 3.24 2.7 1.26 6.62l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77z" />
    </svg>
  )
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      <nav className="h-16 flex items-center px-8 border-b border-slate-100">
        <Link href="/">
          <Image src="/logo.png" alt="Fakturo" width={159} height={32} />
        </Link>
      </nav>
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  )
}

export function AuthHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center mb-8">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      {subtitle && <p className="text-slate-400 mt-1 text-sm">{subtitle}</p>}
    </div>
  )
}

export function GoogleButton({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  const t = useTranslations('auth')
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2.5 border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-sm font-medium py-2.5 rounded-lg transition mb-5"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon className="h-4 w-4" />}
        {t('google')}
      </button>
      <div className="flex items-center gap-3 mb-5">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs text-slate-400">{t('or')}</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
    </>
  )
}

export function SubmitButton({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition"
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

export function PasswordInput({ value, onChange, autoComplete, placeholder, minLength }: {
  value: string
  onChange: (v: string) => void
  autoComplete: string
  placeholder?: string
  minLength?: number
}) {
  const t = useTranslations('auth')
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? '••••••••'}
        className={`${inputClass} pr-10`}
      />
      <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? t('hidePassword') : t('showPassword')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  )
}

export function CodeInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  return (
    <input
      type="text"
      inputMode="numeric"
      required
      autoFocus={autoFocus}
      autoComplete="one-time-code"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder="123456"
      className={`${inputClass} tracking-widest`}
    />
  )
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="block text-xs font-medium text-slate-600 mb-1.5">{children}</label>
}
