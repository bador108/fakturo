import type { MetadataRoute } from 'next'
import { LANDING_SLUGS, LANDING_LOCALES } from '@/lib/seo/landing-pages'
import { posts, lastModified } from '@/lib/blog'
import { LOCALES, type Locale } from '@/lib/countries'
import { localizedPath } from '@/i18n/seo'

const BASE_URL = 'https://fakturo.online'

type Route = { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; locales: readonly Locale[]; lastModified?: Partial<Record<Locale, string>> }

// Skutečná změna obsahu, odkazů nebo strukturovaných dat v nasazení z 19. 10.
// Při další úpravě aktualizuj jen dotčenou stránku a jazyk, nikdy datum buildu.
const SEO_RELEASE_MODIFIED = { cs: '2026-10-19', en: '2026-10-19' } as const
const LANDINGS_MODIFIED = { cs: '2026-11-03', en: '2026-11-03' } as const

// Stránky ve všech jazycích; právní texty mají jen českou a anglickou verzi (ostatní jazyky ukazují na anglickou).
const ROUTES: Route[] = [
  ...LANDING_SLUGS.map(slug => ({ path: `/${slug}`, priority: 0.7, changeFrequency: 'monthly' as const, locales: LANDING_LOCALES, lastModified: LANDINGS_MODIFIED })),
  { path: '/', priority: 1, changeFrequency: 'weekly', locales: LOCALES, lastModified: { ...SEO_RELEASE_MODIFIED, cs: '2026-10-26' } },
  { path: '/funkce', priority: 0.8, changeFrequency: 'monthly', locales: LOCALES, lastModified: { ...SEO_RELEASE_MODIFIED, cs: '2026-11-03' } },
  { path: '/cenik', priority: 0.8, changeFrequency: 'monthly', locales: LOCALES, lastModified: SEO_RELEASE_MODIFIED },
  { path: '/generator', priority: 0.8, changeFrequency: 'monthly', locales: LOCALES, lastModified: { ...SEO_RELEASE_MODIFIED, cs: '2026-11-03' } },
  { path: '/pravidelne-fakturace', priority: 0.6, changeFrequency: 'monthly', locales: LOCALES, lastModified: { cs: '2026-11-03' } },
  { path: '/o-nas', priority: 0.4, changeFrequency: 'monthly', locales: LOCALES },
  { path: '/kontakt', priority: 0.4, changeFrequency: 'yearly', locales: LOCALES },
  { path: '/gdpr', priority: 0.2, changeFrequency: 'yearly', locales: ['cs', 'en'] },
  { path: '/obchodni-podminky', priority: 0.2, changeFrequency: 'yearly', locales: ['cs', 'en'] },
]

export function sitemapEntries(): MetadataRoute.Sitemap {
  // Každá jazyková verze je vlastní položka s odkazy na ostatní (hreflang), jak to chce Google.
  // Datum změny je jen tam, kde ho známe; nasazení samo o sobě obsah nemění.
  const pages = ROUTES.flatMap(({ path, priority, changeFrequency, locales, lastModified: modified }) => {
    const languages = Object.fromEntries(locales.map(l => [l, `${BASE_URL}${localizedPath(l, path)}`]))
    return locales.map(locale => ({
      url: `${BASE_URL}${localizedPath(locale, path)}`,
      lastModified: modified?.[locale],
      changeFrequency,
      priority: locale === 'cs' ? priority : Math.round(priority * 0.8 * 10) / 10,
      alternates: { languages },
    }))
  })

  // Blog a kalkulačka DPH jsou jen česky
  const newest = posts.map(lastModified).sort().at(-1)
  const articles = [
    { url: `${BASE_URL}/blog`, lastModified: newest ? new Date(newest) : undefined, changeFrequency: 'weekly' as const, priority: 0.7 },
    ...posts.map(post => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: new Date(lastModified(post)),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
  const tools = [{ url: `${BASE_URL}/kalkulacka-dph`, changeFrequency: 'yearly' as const, priority: 0.8 }]

  return [...pages, ...tools, ...articles]
}
