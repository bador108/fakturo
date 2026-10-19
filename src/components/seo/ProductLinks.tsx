import Link from 'next/link'
import { localizedPath } from '@/i18n/seo'
import { LANDINGS, LANDING_SLUGS, type LandingSlug } from '@/lib/seo/landing-pages'

const LABELS = {
  cs: ['Faktura online', 'Faktury online', 'Online fakturace', 'Faktura online zdarma', 'Vystavit fakturu online', 'Generátor faktur'],
  en: ['Online invoice', 'Online invoices', 'Online invoicing', 'Free online invoice', 'Create an invoice online', 'Invoice generator'],
}

// Stejné karty, rozestupy a barvy jako průvodci na homepage. Pouze existující jazykové verze.
export function ProductLinks({ locale, exclude }: { locale: string; exclude?: LandingSlug }) {
  if (locale !== 'cs' && locale !== 'en') return null
  return (
    <section aria-label={locale === 'cs' ? 'Fakturace podle tvých potřeb' : 'Invoicing for your needs'} style={{ maxWidth: 1180, margin: '0 auto', padding: '16px 32px 88px' }}>
      <h2 style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 600, letterSpacing: -1.5, lineHeight: 1.1, margin: '0 0 28px' }}>{locale === 'cs' ? 'Fakturace podle tvých potřeb' : 'Invoicing for your needs'}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {LANDING_SLUGS.map((slug, i) => slug === exclude ? null : (
          <Link key={slug} href={localizedPath(locale, `/${slug}`)} className="transition-transform duration-200 ease-out hover:-translate-y-0.5" style={{ display: 'block', padding: '20px 22px', borderRadius: 14, background: '#ffffff', border: '1px solid #ececef', textDecoration: 'none', color: '#0c0c0e' }}>
            <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 4 }}>{LABELS[locale][i]}</div>
            <div style={{ fontSize: 14, lineHeight: 1.55, color: '#6b7280' }}>{LANDINGS[slug][locale].intro}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}
