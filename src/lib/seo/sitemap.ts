import type { MetadataRoute } from 'next'
import { LANDING_SLUGS, LANDING_LOCALES } from '@/lib/seo/landing-pages'
import { posts, lastModified } from '@/lib/blog'
import { LOCALES, type Locale } from '@/lib/countries'
import { INDEXABLE_LOCALES } from '@/lib/seo/indexable-locales'
import { localizedPath } from '@/i18n/seo'

const BASE_URL = 'https://fakturo.online'
// Kořen bez koncového lomítka, stejně jako canonical a hreflang na stránce.
const abs = (path: string) => `${BASE_URL}${path === '/' ? '' : path}`

type Route = { path: string; locales: readonly Locale[]; lastModified?: Partial<Record<Locale, string>> }

// Skutečná změna obsahu, odkazů nebo strukturovaných dat v nasazení z 19. 10.
// Při další úpravě aktualizuj jen dotčenou stránku a jazyk, nikdy datum buildu.
const SEO_RELEASE_MODIFIED = { cs: '2026-10-19', en: '2026-10-19' } as const
// Poslední změna stránek podle git historie (21. 10.).
const LEGAL_MODIFIED = { cs: '2026-10-21', en: '2026-10-21' } as const
const LANDINGS_MODIFIED = { cs: '2026-11-04', en: '2026-11-04' } as const

// Stránky ve všech jazycích; právní texty mají jen českou a anglickou verzi (ostatní jazyky ukazují na anglickou).
const ROUTES: Route[] = [
  ...LANDING_SLUGS.map(slug => ({ path: `/${slug}`, locales: LANDING_LOCALES, lastModified: LANDINGS_MODIFIED })),
  { path: '/', locales: LOCALES, lastModified: LANDINGS_MODIFIED },
  { path: '/funkce', locales: LOCALES, lastModified: LANDINGS_MODIFIED },
  { path: '/cenik', locales: LOCALES, lastModified: SEO_RELEASE_MODIFIED },
  { path: '/generator', locales: LOCALES, lastModified: { ...SEO_RELEASE_MODIFIED, cs: '2026-11-04' } },
  { path: '/pravidelne-fakturace', locales: LOCALES, lastModified: { cs: '2026-11-03', en: '2026-11-03' } },
  { path: '/o-nas', locales: LOCALES, lastModified: LEGAL_MODIFIED },
  { path: '/kontakt', locales: LOCALES, lastModified: LEGAL_MODIFIED },
  { path: '/gdpr', locales: ['cs', 'en'], lastModified: LEGAL_MODIFIED },
  { path: '/obchodni-podminky', locales: ['cs', 'en'], lastModified: LEGAL_MODIFIED },
]

export function sitemapEntries(): MetadataRoute.Sitemap {
  // Každá jazyková verze je vlastní položka s odkazy na ostatní (hreflang), jak to chce Google.
  // Datum změny je jen tam, kde ho známe; nasazení samo o sobě obsah nemění.
  const pages = ROUTES.flatMap(({ path, locales, lastModified: modified }) => {
    const indexedLocales = locales.filter(locale => INDEXABLE_LOCALES.includes(locale))
    const languages = Object.fromEntries(indexedLocales.map(l => [l, abs(localizedPath(l, path))]))
    languages['x-default'] = abs(localizedPath('cs', path))
    return indexedLocales.map(locale => ({
      url: abs(localizedPath(locale, path)),
      lastModified: modified?.[locale],
      alternates: { languages },
    }))
  })

  // Blog a kalkulačka DPH jsou jen česky
  const newest = posts.map(lastModified).sort().at(-1)
  const articles = [
    { url: `${BASE_URL}/blog`, lastModified: newest ? new Date(newest) : undefined },
    ...posts.map(post => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: new Date(lastModified(post)),
    })),
  ]
  const tools = [{ url: `${BASE_URL}/kalkulacka-dph`, lastModified: '2026-10-21' }]

  return [...pages, ...tools, ...articles]
}
