import { LinkIndex } from '@/components/seo/LinkIndex'
import { localizedPath } from '@/i18n/seo'
import { LANDINGS, LANDING_SLUGS, type LandingSlug } from '@/lib/seo/landing-pages'

const LABELS = {
  cs: ['Faktura online zdarma', 'Správa faktur online', 'Vystavení faktury ve Fakturu'],
  en: ['Free online invoice', 'Online invoicing', 'How to create an invoice'],
}

// Stejný rejstřík odkazů jako průvodci na homepage (LinkIndex). Pouze existující jazykové verze.
export function ProductLinks({ locale, exclude }: { locale: string; exclude?: LandingSlug }) {
  if (locale !== 'cs' && locale !== 'en') return null
  const title = locale === 'cs' ? 'Fakturace podle tvých potřeb' : 'Invoicing for your needs'
  const links = LANDING_SLUGS.flatMap((slug, i) => slug === exclude ? [] : [{ href: localizedPath(locale, `/${slug}`), title: LABELS[locale][i], text: LANDINGS[slug][locale].intro }])
  return <LinkIndex label={title} title={title} links={links} itemHeading="div" />
}
