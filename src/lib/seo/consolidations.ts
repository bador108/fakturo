// Trvalá sloučení kanibalizujících URL. Jeden skok na konečnou adresu, bez řetězů.
// Cílové české návody jsou bez prefixu. Homepage existuje ve všech jazycích.
// Vstupní stránka faktura-online-zdarma existuje jen česky a anglicky (jinak /en/…).

export const OTHER_LOCALES = ['en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'] as const
export const ALL_LOCALES = ['cs', ...OTHER_LOCALES] as const
export const LANDING_DEST_LOCALES = ['cs', 'en'] as const

export type ConsolidationKind = 'czech' | 'home' | 'landing'

export const PATH_CONSOLIDATIONS: Record<string, { dest: string; kind: ConsolidationKind }> = {
  '/blog/faktura-online-zdarma-srovnani-2026': { dest: '/blog/fakturacni-program-pro-osvc', kind: 'czech' },
  '/blog/faktura-excel-word': { dest: '/blog/vzor-faktury', kind: 'czech' },
  '/blog/co-je-faktura': { dest: '/blog/nalezitosti-faktury', kind: 'czech' },
  '/blog/proforma-faktura': { dest: '/blog/zalohova-faktura-nebo-danovy-doklad', kind: 'czech' },
  '/vystavit-fakturu-online': { dest: '/blog/jak-vystavit-fakturu', kind: 'czech' },
  '/faktury-online': { dest: '/', kind: 'home' },
  '/online-fakturace': { dest: '/', kind: 'home' },
  '/generator': { dest: '/faktura-online-zdarma', kind: 'landing' },
  '/generator-faktur': { dest: '/faktura-online-zdarma', kind: 'landing' },
  '/faktura-online': { dest: '/faktura-online-zdarma', kind: 'landing' },
}

export const REDIRECTED_BLOG_SLUGS = [
  'faktura-online-zdarma-srovnani-2026',
  'faktura-excel-word',
  'co-je-faktura',
  'proforma-faktura',
] as const

const LOCALE_SET = new Set<string>(ALL_LOCALES)
const LANDING_SET = new Set<string>(LANDING_DEST_LOCALES)

export function splitLocalePath(pathname: string): { locale: string | null; bare: string } {
  const trimmed = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  const parts = trimmed.split('/')
  const seg = parts[1]
  if (seg && LOCALE_SET.has(seg)) {
    return { locale: seg, bare: parts.length <= 2 ? '/' : `/${parts.slice(2).join('/')}` }
  }
  return { locale: null, bare: trimmed || '/' }
}

function destinationFor(rule: { dest: string; kind: ConsolidationKind }, locale: string | null): string {
  if (rule.kind === 'czech') return rule.dest
  if (rule.kind === 'home') return locale && locale !== 'cs' ? `/${locale}` : '/'
  if (!locale || locale === 'cs') return rule.dest
  return `/${LANDING_SET.has(locale) ? locale : 'en'}${rule.dest}`
}

/** Konečná cesta po jednom skoku, nebo null když relace nemá sloučení. */
export function consolidationDestination(
  pathname: string,
  opts: { wantedLocale?: string | null } = {},
): string | null {
  const { locale, bare } = splitLocalePath(pathname)
  const rule = PATH_CONSOLIDATIONS[bare]
  if (!rule) return null

  let dest = destinationFor(rule, locale)

  // Jazyk jen z cookie zvolené návštěvníkem, nikdy podle User-Agenta (bez cookie stejně pro všechny).
  if (!locale && opts.wantedLocale && opts.wantedLocale !== 'cs') {
    if (rule.kind === 'home') dest = `/${opts.wantedLocale}`
    else if (rule.kind === 'landing' && LANDING_SET.has(opts.wantedLocale)) dest = `/${opts.wantedLocale}${rule.dest}`
  }

  const current = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  return dest === current ? null : dest
}

type ConfigRedirect = { source: string; destination: string; statusCode: 301; missing?: { type: 'cookie'; key: string }[] }

// Návštěvník s uloženým jazykem (cookie fakturo_locale) vynechá statické pravidlo bez prefixu a vyřídí ho middleware,
// který zná jeho jazyk. Jinak by šel 301 na českou adresu a pak ještě 307 na jazykovou verzi.
const SAVED_LOCALE_COOKIE = 'fakturo_locale'
const NO_SAVED_LOCALE: ConfigRedirect['missing'] = [{ type: 'cookie', key: SAVED_LOCALE_COOKIE }]

/** Pravidla pro next.config redirects(): každý zdroj jde jedním skokem na konečnou URL. */
export function configRedirects(): ConfigRedirect[] {
  const other = OTHER_LOCALES.join('|')
  const rules: ConfigRedirect[] = []
  for (const [bare, rule] of Object.entries(PATH_CONSOLIDATIONS)) {
    const source = bare === '/' ? '/' : bare
    const destCs = destinationFor(rule, null)
    rules.push({ source, destination: destCs, statusCode: 301, missing: NO_SAVED_LOCALE })
    rules.push({ source: `/cs${source}`, destination: destCs, statusCode: 301 })
    if (rule.kind === 'czech') {
      rules.push({ source: `/:locale(${other})${source}`, destination: destCs, statusCode: 301 })
    } else if (rule.kind === 'home') {
      rules.push({ source: `/:locale(${other})${source}`, destination: '/:locale', statusCode: 301 })
    } else {
      rules.push({ source: `/:locale(${other})${source}`, destination: `/en${rule.dest}`, statusCode: 301 })
    }
  }
  return rules
}
