// Jediný zdroj odkazů pro horní lištu a patičku veřejného webu. Texty jsou v překladech (nav.items.<id>),
// tady jsou jen adresy a v jakých jazycích stránka existuje. Test tests/site-nav.test.mjs hlídá, že každá
// adresa vede na existující stránku a ne na přesměrování.

// cs = jen česky (blog a nástroje o českých předpisech), landing = česky a anglicky (vstupní stránka), all = všude.
export type NavScope = 'all' | 'cs' | 'landing'

export type NavItemId =
  | 'generator' | 'overview' | 'recurring' | 'matching' | 'accountant' | 'pricing'
  | 'freelancers' | 'nonVat' | 'abroad' | 'individuals'
  | 'blog' | 'template' | 'requirements' | 'howTo' | 'vatCalc' | 'qrPay' | 'icoLookup' | 'invoiceTemplates'
  | 'alternativa' | 'prechodIdoklad' | 'prechodMoney' | 'exportPohoda' | 'qrOnInvoice'
  | 'editorial' | 'about' | 'contact'

export const NAV_ITEMS: Record<NavItemId, { href: string; scope: NavScope }> = {
  generator: { href: '/faktura-online-zdarma', scope: 'landing' },
  overview: { href: '/funkce', scope: 'all' },
  recurring: { href: '/pravidelne-fakturace', scope: 'all' },
  matching: { href: '/blog/parovani-plateb-z-bankovniho-vypisu', scope: 'cs' },
  accountant: { href: '/blog/jak-poslat-fakturu-ucetni', scope: 'cs' },
  pricing: { href: '/cenik', scope: 'all' },
  freelancers: { href: '/blog/fakturacni-program-pro-osvc', scope: 'cs' },
  nonVat: { href: '/blog/faktura-neplatce-dph', scope: 'cs' },
  abroad: { href: '/blog/faktura-do-zahranici', scope: 'cs' },
  individuals: { href: '/blog/faktura-fyzicke-osobe', scope: 'cs' },
  blog: { href: '/blog', scope: 'cs' },
  template: { href: '/blog/vzor-faktury', scope: 'cs' },
  requirements: { href: '/blog/nalezitosti-faktury', scope: 'cs' },
  howTo: { href: '/blog/jak-vystavit-fakturu', scope: 'cs' },
  vatCalc: { href: '/kalkulacka-dph', scope: 'cs' },
  qrPay: { href: '/generator-qr-platby', scope: 'cs' },
  icoLookup: { href: '/vyhledavani-ico', scope: 'cs' },
  invoiceTemplates: { href: '/sablony-faktur', scope: 'cs' },
  alternativa: { href: '/alternativa-k-fakturoidu', scope: 'cs' },
  prechodIdoklad: { href: '/prechod-z-idokladu', scope: 'cs' },
  prechodMoney: { href: '/prechod-z-money-s3', scope: 'cs' },
  exportPohoda: { href: '/export-faktur-do-pohody', scope: 'cs' },
  qrOnInvoice: { href: '/qr-platba-na-fakture', scope: 'cs' },
  editorial: { href: '/jak-pisu-navody', scope: 'cs' },
  about: { href: '/o-nas', scope: 'all' },
  contact: { href: '/kontakt', scope: 'all' },
}

export type NavEntry =
  | { kind: 'menu'; id: 'features' | 'audience' | 'resources'; items: NavItemId[] }
  | { kind: 'link'; id: NavItemId }

// Pořadí podle struktury iDokladu: rozbalovací Funkce, rozbalovací Pro koho, samostatný Ceník, rozbalovací Zdroje.
export const NAV_ENTRIES: NavEntry[] = [
  { kind: 'menu', id: 'features', items: ['generator', 'overview', 'recurring', 'matching', 'accountant'] },
  { kind: 'menu', id: 'audience', items: ['freelancers', 'nonVat', 'abroad', 'individuals', 'alternativa'] },
  { kind: 'link', id: 'pricing' },
  { kind: 'menu', id: 'resources', items: ['blog', 'template', 'requirements', 'vatCalc', 'qrPay', 'icoLookup', 'invoiceTemplates', 'about', 'contact'] },
]

export const FOOTER_COLUMNS: { id: 'features' | 'audience' | 'resources' | 'company'; items: NavItemId[] }[] = [
  { id: 'features', items: ['generator', 'overview', 'recurring', 'matching', 'accountant', 'exportPohoda', 'qrOnInvoice', 'pricing'] },
  { id: 'audience', items: ['freelancers', 'nonVat', 'abroad', 'individuals', 'alternativa', 'prechodIdoklad', 'prechodMoney'] },
  { id: 'resources', items: ['blog', 'template', 'requirements', 'howTo', 'vatCalc', 'qrPay', 'icoLookup', 'invoiceTemplates', 'editorial'] },
  { id: 'company', items: ['about', 'contact'] },
]

export function isAvailable(id: NavItemId, locale: string): boolean {
  const { scope } = NAV_ITEMS[id]
  if (scope === 'all') return true
  if (scope === 'cs') return locale === 'cs'
  return locale === 'cs' || locale === 'en'
}

export type ResolvedEntry =
  | { kind: 'menu'; id: 'features' | 'audience' | 'resources'; items: NavItemId[] }
  | { kind: 'link'; id: NavItemId }

// Menu s jedinou položkou se změní na obyčejný odkaz, prázdné menu zmizí.
export function resolveNav(locale: string): ResolvedEntry[] {
  const out: ResolvedEntry[] = []
  for (const entry of NAV_ENTRIES) {
    if (entry.kind === 'link') {
      if (isAvailable(entry.id, locale)) out.push(entry)
      continue
    }
    const items = entry.items.filter(id => isAvailable(id, locale))
    if (items.length >= 2) out.push({ kind: 'menu', id: entry.id, items })
    else if (items.length === 1) out.push({ kind: 'link', id: items[0] })
  }
  return out
}

export function resolveFooter(locale: string) {
  return FOOTER_COLUMNS
    .map(col => ({ id: col.id, items: col.items.filter(id => isAvailable(id, locale)) }))
    .filter(col => col.items.length > 0)
}
