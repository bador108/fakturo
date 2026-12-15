import { posts, lastModified } from '@/lib/blog'
import { INDEXABLE_LOCALES } from '@/lib/seo/indexable-locales'
import { localizedPath } from '@/i18n/seo'

// Sitemap.xml fakturo.online, napsaná znovu 15. 12. 2026 podle vzoru madebyjay.cz/sitemap.xml:
// jeden prostý <urlset>, u každé adresy jen <loc> a <lastmod>, žádné changefreq, priority ani další jmenné prostory.
// Jazykové verze (hreflang cs/en/x-default) zůstávají v <head> stránek, Google je čte i odtud.

const BASE_URL = 'https://fakturo.online'
// Kořen bez koncového lomítka, stejně jako canonical na stránce.
const abs = (path: string) => BASE_URL + (path === '/' ? '' : path)

type LocalizedPage = { path: string; cs: string; en: string }
type CzechPage = { path: string; lastmod: string }

// Datum = den poslední obsahové změny stránky podle git historie. Nasazení ani technická úprava (JSON-LD,
// značky, animace) obsah nemění, proto se datum při nich neposouvá.

// Stránky s českou i anglickou verzí.
const LOCALIZED_PAGES: LocalizedPage[] = [
  // 2026-11-17: nové texty o párování plateb, roční ceny v HTML ceníku, úprava úvodu.
  // cs 2026-11-30 (PR #54): český úvod a FAQ. cs 2026-12-02 (PR #56): odkazy na články pod FAQ.
  { path: '/', cs: '2026-12-02', en: '2026-11-17' },
  // 2026-11-24: české title, H1 a úvod landingu. 2026-11-30 (PR #53, #54): snímky postupu, kratší úvod a FAQ.
  // cs 2026-12-04 (PR #57): přepsaný obsah a sekce o razítku a podpisu. en: jen přesun textu a úrovně nadpisů.
  { path: '/faktura-online-zdarma', cs: '2026-12-04', en: '2026-11-17' },
  // cs 2026-12-04 (PR #57): nová sekce „Tři situace, ve kterých se Fakturo hodí“.
  { path: '/funkce', cs: '2026-12-04', en: '2026-11-05' },
  // 2026-11-17: roční ceny v HTML ceníku. 2026-11-24: český title/description.
  // cs 2026-11-30 (PR #53, #54): snímky z appky a nový úvod. cs 2026-12-04 (PR #57): nové sekce.
  { path: '/cenik', cs: '2026-12-04', en: '2026-11-17' },
  { path: '/pravidelne-fakturace', cs: '2026-11-05', en: '2026-11-05' },
  // cs 2026-12-04 (PR #57): nové sekce Proč Fakturo vzniklo, Jak píšeme návody, Co Fakturo neumí.
  { path: '/o-nas', cs: '2026-12-04', en: '2026-11-05' },
  { path: '/kontakt', cs: '2026-11-05', en: '2026-11-05' },
  { path: '/gdpr', cs: '2026-10-21', en: '2026-10-21' },
  { path: '/obchodni-podminky', cs: '2026-10-21', en: '2026-10-21' },
]

// Stránky, které existují jen česky (nástroje, přechod od konkurence, redakční zásady).
const CZECH_PAGES: CzechPage[] = [
  // 2026-11-30 (PR #53, #54): snímek z appky a delší úvod.
  { path: '/kalkulacka-dph', lastmod: '2026-11-30' },
  { path: '/jak-pisu-navody', lastmod: '2026-11-16' },
  { path: '/alternativa-k-fakturoidu', lastmod: '2026-11-27' },
  { path: '/prechod-z-idokladu', lastmod: '2026-11-27' },
  { path: '/prechod-z-money-s3', lastmod: '2026-11-27' },
  { path: '/export-faktur-do-pohody', lastmod: '2026-11-27' },
  // 2026-12-04 (PR #57): přepsaný úvod s odkazem na generátor QR platby.
  { path: '/qr-platba-na-fakture', lastmod: '2026-12-04' },
  // 2026-11-30 (PR #54): delší úvod a FAQ. 2026-12-04 (PR #57): věta s odkazy na stránku a článek o QR platbě.
  { path: '/generator-qr-platby', lastmod: '2026-12-04' },
  { path: '/vyhledavani-ico', lastmod: '2026-11-27' },
  // 2026-12-04 (PR #57): věta pod úvodem s odkazem na článek vzor faktury.
  { path: '/sablony-faktur', lastmod: '2026-12-04' },
]

// 2026-12-10 (PR #59): z výpisu blogu zmizel článek s noindex, výpis a kategorie ukazují jen indexované články.
const BLOG_INDEX_CHANGED = '2026-12-10'

type Entry = { loc: string; lastmod: string }

export function sitemapEntries(): Entry[] {
  const entries: Entry[] = []

  for (const page of LOCALIZED_PAGES) {
    for (const locale of ['cs', 'en'] as const) {
      if (!INDEXABLE_LOCALES.includes(locale)) continue
      entries.push({ loc: abs(localizedPath(locale, page.path)), lastmod: page[locale] })
    }
  }

  for (const page of CZECH_PAGES) entries.push({ loc: abs(page.path), lastmod: page.lastmod })

  // Blog je jen česky. Články s noindex a články přesměrované (301) do sitemapy nepatří.
  const indexedPosts = posts.filter(post => !post.noindex)
  const newestPost = indexedPosts.map(lastModified).sort().at(-1) ?? ''
  entries.push({ loc: abs('/blog'), lastmod: newestPost > BLOG_INDEX_CHANGED ? newestPost : BLOG_INDEX_CHANGED })
  for (const post of indexedPosts) entries.push({ loc: abs('/blog/' + post.slug), lastmod: lastModified(post) })

  return entries
}

const escapeXml = (value: string) => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[character]!))

export function sitemapXml(entries: Entry[] = sitemapEntries()): string {
  const urls = entries.map(({ loc, lastmod }) => [
    '  <url>',
    '    <loc>' + escapeXml(loc) + '</loc>',
    '    <lastmod>' + escapeXml(lastmod.slice(0, 10)) + '</lastmod>',
    '  </url>',
  ].join('\n'))
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}
