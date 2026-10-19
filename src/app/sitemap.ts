import type { MetadataRoute } from 'next'
import { LANDING_SLUGS, LANDING_LOCALES } from '@/lib/seo/landing-pages'
import { posts, lastModified } from '@/lib/blog'
import { LOCALES, type Locale } from '@/lib/countries'
import { localizedPath } from '@/i18n/seo'

const BASE_URL = 'https://fakturo.online'

type Route = { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; locales: readonly Locale[] }

// Stránky ve všech jazycích; právní texty mají jen českou a anglickou verzi (ostatní jazyky ukazují na anglickou).
const ROUTES: Route[] = [
  ...LANDING_SLUGS.map(slug => ({ path: `/${slug}`, priority: 0.7, changeFrequency: 'monthly' as const, locales: LANDING_LOCALES })),
  { path: '/', priority: 1, changeFrequency: 'weekly', locales: LOCALES },
  { path: '/funkce', priority: 0.8, changeFrequency: 'monthly', locales: LOCALES },
  { path: '/cenik', priority: 0.8, changeFrequency: 'monthly', locales: LOCALES },
  { path: '/generator', priority: 0.8, changeFrequency: 'monthly', locales: LOCALES },
  { path: '/pravidelne-fakturace', priority: 0.6, changeFrequency: 'monthly', locales: LOCALES },
  { path: '/o-nas', priority: 0.4, changeFrequency: 'monthly', locales: LOCALES },
  { path: '/kontakt', priority: 0.4, changeFrequency: 'yearly', locales: LOCALES },
  { path: '/gdpr', priority: 0.2, changeFrequency: 'yearly', locales: ['cs', 'en'] },
  { path: '/obchodni-podminky', priority: 0.2, changeFrequency: 'yearly', locales: ['cs', 'en'] },
]

export default function sitemap(): MetadataRoute.Sitemap {
  // Každá jazyková verze je vlastní položka s odkazy na ostatní (hreflang), jak to chce Google.
  // Datum změny jen u článků — „změněno dnes“ u každé stránky při každém nasazení by Google přestal brát vážně.
  const pages = ROUTES.flatMap(({ path, priority, changeFrequency, locales }) => {
    const languages = Object.fromEntries(locales.map(l => [l, `${BASE_URL}${localizedPath(l, path)}`]))
    return locales.map(locale => ({
      url: `${BASE_URL}${localizedPath(locale, path)}`,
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
