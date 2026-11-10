import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CookieSettingsLink } from '@/components/consent/SiteAnalytics'

const C = {
  bg: '#ffffff',
  fg: '#0c0c0e',
  muted: '#6b7280',
  border: '#ececef',
}

const cols = [
  {
    title: 'product',
    items: [
      { label: 'features', href: '/funkce' },
      { label: 'pricing', href: '/cenik' },
      { label: 'generator', href: '/generator' },
      { label: 'freeInvoice', href: '/faktura-online-zdarma' },
      { label: 'onlineInvoices', href: '/faktury-online' },
      { label: 'createInvoice', href: '/vystavit-fakturu-online' },
      { label: 'recurring', href: '/pravidelne-fakturace' },
    ],
  },
  {
    title: 'company',
    items: [
      { label: 'about', href: '/o-nas' },
      { label: 'blog', href: '/blog' },
      { label: 'contact', href: '/kontakt' },
    ],
  },
  {
    title: 'help',
    items: [
      { label: 'guideWhat', href: '/blog/co-je-faktura' },
      { label: 'guideTemplate', href: '/blog/vzor-faktury' },
      { label: 'guideHowTo', href: '/blog/jak-vystavit-fakturu' },
      { label: 'guideRequirements', href: '/blog/nalezitosti-faktury' },
      { label: 'guideNoVat', href: '/blog/faktura-bez-dph' },
      { label: 'guideAbroad', href: '/blog/faktura-do-zahranici' },
      { label: 'vatCalculator', href: '/kalkulacka-dph' },
      { label: 'gdpr', href: '/gdpr' },
      { label: 'terms', href: '/obchodni-podminky' },
    ],
  },
] as const

// Blog, návody a kalkulačka jsou o českých předpisech, v jiných jazycích je nenabízíme.
const CS_ONLY = ['/blog', '/kalkulacka-dph']
// Vstupní stránky existují jen česky a anglicky.
const LANDING_ONLY = ['/faktura-online-zdarma', '/faktury-online', '/vystavit-fakturu-online']

export function PublicFooter() {
  const t = useTranslations('footer')
  const locale = useLocale()
  return (
    <footer style={{ borderTop: `1px solid ${C.border}`, padding: '64px 32px 32px', maxWidth: 1280, margin: '0 auto' }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-8 md:gap-12" style={{ marginBottom: 48 }}>
        <div>
          <div style={{ marginBottom: 16 }}>
            <Image src="/logo.png" alt="Fakturo" width={144} height={29} />
          </div>
          <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.6, maxWidth: 280 }}>
            {t('tagline')}
          </div>
        </div>
        {cols.map(col => (
          <div key={col.title}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 14 }}>{t(col.title)}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {col.items.filter(it =>
                (locale === 'cs' || !CS_ONLY.some(p => it.href.startsWith(p)))
                && (locale === 'cs' || locale === 'en' || !LANDING_ONLY.includes(it.href))
              ).map(it => (
                <Link
                  key={it.href}
                  href={it.href}
                  style={{ fontSize: 14, color: C.muted, textDecoration: 'none' }}
                >
                  {t(it.label)}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div style={{
        paddingTop: 24, borderTop: `1px solid ${C.border}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        fontSize: 13, color: C.muted, flexWrap: 'wrap', gap: 12,
      }}>
        <span>{t('rights', { year: 2026 })}</span>
        <div style={{ display: 'flex', gap: 24 }}>
          <Link href="/gdpr" style={{ color: 'inherit', textDecoration: 'none' }}>{t('gdpr')}</Link>
          <Link href="/obchodni-podminky" style={{ color: 'inherit', textDecoration: 'none' }}>{t('terms')}</Link>
          <CookieSettingsLink />
        </div>
      </div>
    </footer>
  )
}
