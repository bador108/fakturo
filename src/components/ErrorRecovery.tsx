'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import { recoveryCopy, recoveryHome, recoveryLocale } from '@/lib/error-recovery'
import type { Locale } from '@/lib/countries'

const action: CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 46, padding: '11px 18px', borderRadius: 10, font: 'inherit', fontSize: 15, fontWeight: 600, cursor: 'pointer', textDecoration: 'none', boxSizing: 'border-box' }

export function ErrorRecovery({ reset, locale: initialLocale = 'cs' }: { reset: () => void; locale?: Locale }) {
  const [locale, setLocale] = useState<Locale>(initialLocale)
  useEffect(() => { setLocale(recoveryLocale(window.location.pathname)) }, [])
  const copy = recoveryCopy[locale]

  return (
    <main lang={locale} style={{ minHeight: '100vh', display: 'grid', alignItems: 'center', padding: '40px 24px', boxSizing: 'border-box', background: '#fffcf6', color: '#0c0c0e', fontFamily: 'var(--font-dm-sans, -apple-system), system-ui, sans-serif' }}>
      <section aria-labelledby="recovery-title" style={{ width: '100%', maxWidth: 560, margin: '0 auto' }}>
        <a href={recoveryHome(locale)} style={{ color: '#15803d', fontWeight: 700, fontSize: 22, textDecoration: 'none', letterSpacing: '-0.8px' }}>fakturo<span style={{ color: '#0c0c0e' }}>.</span></a>
        <h1 id="recovery-title" style={{ margin: '32px 0 16px', fontSize: 'clamp(1.75rem, 5vw, 2.5rem)', lineHeight: 1.15, letterSpacing: '-1px', fontWeight: 600 }}>{copy.title}</h1>
        <p style={{ margin: '0 0 28px', fontSize: 17, lineHeight: 1.65, color: '#5b626d' }}>{copy.text}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button type="button" onClick={reset} style={{ ...action, background: '#15803d', color: '#fff', border: '1px solid #15803d' }}>{copy.retry}</button>
          <button type="button" onClick={() => window.location.reload()} style={{ ...action, background: '#fff', color: '#1f1f23', border: '1px solid #d8dadd' }}>{copy.reload}</button>
        </div>
        <a href={recoveryHome(locale)} style={{ display: 'inline-block', marginTop: 24, color: '#15803d', fontSize: 15, textUnderlineOffset: 4 }}>{copy.home}</a>
      </section>
    </main>
  )
}
