import type React from 'react'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CookieSettingsLink } from '@/components/consent/SiteAnalytics'
import { AuthLink } from '@/components/home/HomeAuthLinks'
import { NAV_ITEMS, isAvailable, resolveFooter, type NavItemId } from '@/lib/site-nav'

const C = {
  bg: '#ffffff',
  fg: '#0c0c0e',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#f6f5f0',
}

const COLUMN_TITLE = {
  features: 'colFeatures', audience: 'colAudience', resources: 'colResources', company: 'colCompany',
} as const

// Sloupce odkazů jako u iDokladu (Vlastnosti, Užitečné, Blog, Komunita), jen s odkazy na stránky Fakturo.
// Pruh nahoře s výzvou se na úvodní stránce nezobrazuje, tam je výzva hned nad patičkou.
export function PublicFooter({ cta = true }: { cta?: boolean }) {
  const t = useTranslations('footer')
  const tn = useTranslations('nav')
  const locale = useLocale()
  const columns = resolveFooter(locale)
  const label = (id: NavItemId) => (id === 'pricing' ? tn('pricing') : tn(`items.${id}.title`))
  return (
    <footer style={{ borderTop: `1px solid ${C.border}`, padding: '48px clamp(20px, 5vw, 32px) 32px', maxWidth: 1280, margin: '0 auto' }}>
      {cta && (
        <div
          className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
          style={{ background: C.soft, border: `1px solid ${C.border}`, borderRadius: 20, padding: 'clamp(20px, 4vw, 28px) clamp(20px, 4vw, 32px)', marginBottom: 48 }}
        >
          <div>
            <div style={{ fontSize: 'clamp(1.15rem, 2.4vw, 1.4rem)', fontWeight: 600, letterSpacing: '-0.02em' }}>{t('ctaTitle')}</div>
            <div style={{ fontSize: 14, color: C.muted, marginTop: 4, lineHeight: 1.55, maxWidth: 460 }}>{t('ctaText')}</div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAvailable('generator', locale) && (
              <Link
                href={NAV_ITEMS.generator.href}
                className="fk-lift-btn"
                style={{ padding: '12px 20px', borderRadius: 10, border: `1.5px solid #d4d4d8`, background: C.bg, fontSize: 14, fontWeight: 600, color: C.fg, textDecoration: 'none' }}
              >
                {t('ctaGenerator')}
              </Link>
            )}
            <AuthLink
              style={{ padding: '12px 20px', borderRadius: 10, background: C.primary, color: '#fff', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}
              signedOutLabel={t('ctaSignUp')}
              signedInLabel={tn('dashboard')}
            />
          </div>
        </div>
      )}
      <div
        className="grid grid-cols-2 gap-x-6 gap-y-10 md:gap-x-10 md:[grid-template-columns:1.5fr_repeat(var(--cols),minmax(0,1fr))]"
        style={{ '--cols': columns.length, marginBottom: 48 } as React.CSSProperties}
      >
        <div className="col-span-2 md:col-span-1">
          <div style={{ marginBottom: 16 }}>
            <Image src="/logo.png" alt="Fakturo" width={144} height={29} />
          </div>
          <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, maxWidth: 260 }}>
            {t('tagline')}
          </div>
        </div>
        {columns.map(col => (
          <nav key={col.id} aria-label={t(COLUMN_TITLE[col.id])}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 14 }}>{t(COLUMN_TITLE[col.id])}</div>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 9, listStyle: 'none', margin: 0, padding: 0 }}>
              {col.items.map(id => (
                <li key={id}>
                  <Link href={NAV_ITEMS[id].href} className="fk-footer-link" style={{ fontSize: 14, color: C.muted, textDecoration: 'none' }}>
                    {label(id)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div style={{
        paddingTop: 24, borderTop: `1px solid ${C.border}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontSize: 13, color: C.muted, flexWrap: 'wrap', gap: 12,
      }}>
        <span>{t('rights', { year: 2026 })}</span>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <Link href="/gdpr" style={{ color: 'inherit', textDecoration: 'none' }}>{t('gdpr')}</Link>
          <Link href="/obchodni-podminky" style={{ color: 'inherit', textDecoration: 'none' }}>{t('terms')}</Link>
          <CookieSettingsLink />
        </div>
      </div>
    </footer>
  )
}
