import type { MetadataRoute } from 'next'
import { LANDING_SLUGS, LANDING_LOCALES } from '@/lib/seo/landing-pages'
import { posts, lastModified } from '@/lib/blog'
import { LOCALES, type Locale } from '@/lib/countries'
import { INDEXABLE_LOCALES } from '@/lib/seo/indexable-locales'
import { PRECHOD_PATHS, PRECHOD_LASTMOD, TOOL_PATHS, TOOL_LASTMOD } from '@/lib/seo/cs-only-paths'
import { localizedPath } from '@/i18n/seo'

const BASE_URL = 'https://fakturo.online'
// Nástroje, jejichž obsah se změnil později než ostatní (jinak platí TOOL_LASTMOD).
// 2026-11-30 (PR #54): delší úvod a FAQ generátoru QR plateb.
// 2026-12-04 (PR #57): věta pod úvodem s odkazy na stránku a článek o QR platbě (generátor),
// věta pod úvodem s odkazem na článek vzor faktury (šablony).
const TOOL_PATH_LASTMOD: Partial<Record<string, string>> = {
  '/generator-qr-platby': '2026-12-04',
  '/sablony-faktur': '2026-12-04',
}
// Stránky přechodu, jejichž obsah se změnil později než ostatní (jinak platí PRECHOD_LASTMOD).
// 2026-12-04 (PR #57): přepsaný úvod stránky QR platba na faktuře s odkazem na generátor QR platby.
const PRECHOD_PATH_LASTMOD: Partial<Record<string, string>> = { '/qr-platba-na-fakture': '2026-12-04' }
// Kořen bez koncového lomítka, stejně jako canonical a hreflang na stránce.
const abs = (path: string) => `${BASE_URL}${path === '/' ? '' : path}`

type Route = { path: string; locales: readonly Locale[]; lastModified?: Partial<Record<Locale, string>> }

// Data posledních obsahových změn podle git historie, nezávisle na datu buildu.
const LEGAL_MODIFIED = { cs: '2026-10-21', en: '2026-10-21' } as const
const PRODUCT_SCHEMA_MODIFIED = { cs: '2026-11-05', en: '2026-11-05' } as const
// 2026-11-17: nové texty o párování plateb, roční ceny ve statickém HTML ceníku (cs/en), úprava úvodu.
// 2026-11-30 (PR #54): český úvod a FAQ homepage. Anglická verze beze změny.
// 2026-12-02 (PR #56): dva odkazy na články vzor faktury a náležitosti faktury pod FAQ české homepage.
const HOME_PRICING_MODIFIED = { cs: '2026-12-02', en: '2026-11-17' } as const
// 2026-11-24: úprava českého title/description ceníku (GSC brandový SERP). Anglická verze beze změny.
// 2026-11-30 (PR #53, #54): snímky z appky a nový úvod české verze.
// 2026-12-04 (PR #57): nové české sekce (roční náklady, který tarif se hodí komu, zrušení a vrácení peněz).
const PRICING_PAGE_MODIFIED = { cs: '2026-12-04', en: '2026-11-17' } as const
// 2026-11-24: české title, H1 a úvod landingu (GSC). Anglická verze beze změny.
// 2026-11-30 (PR #53, #54): snímky postupu, kratší úvod a FAQ české verze.
// 2026-12-04 (PR #57): přepsaný český obsah landingu a nová sekce o razítku a podpisu. Anglická verze:
// stejný text, jen přesunutý nad generátor a jiné úrovně nadpisů, proto beze změny.
const LANDING_MODIFIED = { cs: '2026-12-04', en: '2026-11-17' } as const

// Stránky ve všech jazycích; právní texty mají jen českou a anglickou verzi (ostatní jazyky ukazují na anglickou).
const ROUTES: Route[] = [
  ...LANDING_SLUGS.map(slug => ({ path: `/${slug}`, locales: LANDING_LOCALES, lastModified: LANDING_MODIFIED })),
  { path: '/', locales: LOCALES, lastModified: HOME_PRICING_MODIFIED },
  // 2026-12-04 (PR #57): nová česká sekce „Tři situace, ve kterých se Fakturo hodí“. Anglická verze beze změny.
  { path: '/funkce', locales: LOCALES, lastModified: { cs: '2026-12-04', en: PRODUCT_SCHEMA_MODIFIED.en } },
  { path: '/cenik', locales: LOCALES, lastModified: PRICING_PAGE_MODIFIED },
  { path: '/pravidelne-fakturace', locales: LOCALES, lastModified: PRODUCT_SCHEMA_MODIFIED },
  // 2026-12-04 (PR #57): nové české sekce (Proč Fakturo vzniklo, Jak píšeme návody, Co Fakturo neumí).
  { path: '/o-nas', locales: LOCALES, lastModified: { cs: '2026-12-04', en: '2026-11-05' } },
  { path: '/kontakt', locales: LOCALES, lastModified: PRODUCT_SCHEMA_MODIFIED },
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

  // Blog, kalkulačka DPH a redakční zásady jsou jen česky. Do sitemapy nepatří články s noindex.
  const indexedPosts = posts.filter(post => !post.noindex)
  const newest = indexedPosts.map(lastModified).sort().at(-1)
  const articles = [
    { url: `${BASE_URL}/blog`, lastModified: newest ? new Date(newest) : undefined },
    ...indexedPosts.map(post => ({
      url: `${BASE_URL}/blog/${post.slug}`,
      lastModified: new Date(lastModified(post)),
    })),
  ]
  const tools = [
    // 2026-11-30 (PR #53, #54): snímek z appky a delší úvod.
    { url: `${BASE_URL}/kalkulacka-dph`, lastModified: '2026-11-30' },
    { url: `${BASE_URL}/jak-pisu-navody`, lastModified: '2026-11-16' },
    ...PRECHOD_PATHS.map(path => ({ url: `${BASE_URL}${path}`, lastModified: PRECHOD_PATH_LASTMOD[path] ?? PRECHOD_LASTMOD })),
    ...TOOL_PATHS.map(path => ({ url: `${BASE_URL}${path}`, lastModified: TOOL_PATH_LASTMOD[path] ?? TOOL_LASTMOD })),
  ]

  return [...pages, ...tools, ...articles]
}
