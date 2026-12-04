import { novinkyLogoStartVies } from './posts/novinky-logo-start-a-vies-listopad-2026'
import { fakturaZdarmaSrovnani } from './posts/faktura-online-zdarma-srovnani-2026'
import { parovaniPlateb } from './posts/parovani-plateb-z-bankovniho-vypisu'
import { poslatFakturuUcetni } from './posts/jak-poslat-fakturu-ucetni'
import type { Post } from './types'
import { REDIRECTED_BLOG_SLUGS } from '@/lib/seo/consolidations'
import { nalezitostiFaktury } from './posts/nalezitosti-faktury'
import { fakturaNeplatceDph } from './posts/faktura-neplatce-dph'
import { kdyStatPlatcemDph } from './posts/kdy-se-stat-platcem-dph'
import { upominkaNezaplacenaFaktura } from './posts/upominka-nezaplacena-faktura'
import { zalohovaFaktura } from './posts/zalohova-faktura-nebo-danovy-doklad'
import { qrPlatba } from './posts/qr-platba-na-fakture'
import { vydajeOsvc } from './posts/vydaje-osvc-a-uctenky'
import { pravidelnaFakturace } from './posts/pravidelna-fakturace'
import { vzorFaktury } from './posts/vzor-faktury'
import { jakVystavitFakturu } from './posts/jak-vystavit-fakturu'
import { opravnyDoklad } from './posts/opravny-danovy-doklad-dobropis'
import { fakturaDoZahranici } from './posts/faktura-do-zahranici'
import { prenesenaDanovaPovinnost } from './posts/prenesena-danova-povinnost'
import { splatnostFaktury } from './posts/splatnost-faktury'
import { cislovaniFaktur } from './posts/cislovani-faktur'
import { duzp } from './posts/duzp-datum-zdanitelneho-plneni'
import { proformaFaktura } from './posts/proforma-faktura'
import { cenovaNabidka } from './posts/cenova-nabidka-vzor'
import { pausalniDan2026 } from './posts/pausalni-dan-2026'
import { fakturaVEurech } from './posts/faktura-v-eurech'
import { elektronickaFaktura } from './posts/elektronicka-faktura-isdoc'
import { fakturacniProgram } from './posts/fakturacni-program-pro-osvc'
import { coJeFaktura } from './posts/co-je-faktura'
import { fakturaExcelWord } from './posts/faktura-excel-word'
import { variabilniSymbol } from './posts/variabilni-symbol'
import { danovyDoklad } from './posts/danovy-doklad'
import { fakturaBezDph } from './posts/faktura-bez-dph'
import { fakturaMeziPlatcemANeplatcem } from './posts/faktura-mezi-platcem-a-neplatcem-dph'
import { fakturaAnglicky } from './posts/faktura-anglicky'
import { poslatFakturuEmailem } from './posts/jak-poslat-fakturu-emailem'
import { fakturaVMobilu } from './posts/faktura-v-mobilu'
import { fakturaFyzickeOsobe } from './posts/faktura-fyzicke-osobe'
import { vymahaniNezaplaceneFaktury } from './posts/vymahani-nezaplacene-faktury'
import { odvodyOsvc } from './posts/odvody-osvc'
import { danovaEvidenceOsvc } from './posts/danova-evidence-osvc'
import { identifikovanaOsobaDph } from './posts/identifikovana-osoba-dph'

// Pořadí = pořadí na blogu (v rámci kategorie). Nahoře průvodci, které lidé hledají nejčastěji.
export const posts: Post[] = [
  novinkyLogoStartVies,
  parovaniPlateb,
  poslatFakturuUcetni,
  vzorFaktury,
  jakVystavitFakturu,
  nalezitostiFaktury,
  fakturaNeplatceDph,
  cislovaniFaktur,
  zalohovaFaktura,
  elektronickaFaktura,
  fakturaVMobilu,
  fakturacniProgram,
  kdyStatPlatcemDph,
  identifikovanaOsobaDph,
  fakturaMeziPlatcemANeplatcem,
  danovyDoklad,
  fakturaBezDph,
  fakturaDoZahranici,
  prenesenaDanovaPovinnost,
  duzp,
  fakturaVEurech,
  opravnyDoklad,
  splatnostFaktury,
  variabilniSymbol,
  poslatFakturuEmailem,
  upominkaNezaplacenaFaktura,
  vymahaniNezaplaceneFaktury,
  qrPlatba,
  cenovaNabidka,
  fakturaFyzickeOsobe,
  fakturaAnglicky,
  pravidelnaFakturace,
  pausalniDan2026,
  odvodyOsvc,
  danovaEvidenceOsvc,
  vydajeOsvc,
]

export const redirectedPosts: Post[] = [fakturaZdarmaSrovnani, fakturaExcelWord, coJeFaktura, proformaFaktura]
export const redirectedBlogSlugs: readonly string[] = REDIRECTED_BLOG_SLUGS

export function getPost(slug: string): Post | undefined {
  return posts.find(p => p.slug === slug)
}

function stripInline(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
}

// Pořadí kategorií na blogu. Kategorie, která tu chybí, se zařadí na konec.
const CATEGORY_ORDER = ['Základy fakturace', 'Šablony a nástroje', 'DPH', 'Platby a upomínky', 'Zakázky a klienti', 'Automatizace', 'Daně a odvody', 'Výdaje']

export function postsByCategory(): { category: string; posts: Post[] }[] {
  const categories = Array.from(new Set(posts.map(p => p.category)))
  const rank = (c: string) => (CATEGORY_ORDER.includes(c) ? CATEGORY_ORDER.indexOf(c) : CATEGORY_ORDER.length)
  return categories
    .sort((a, b) => rank(a) - rank(b))
    .map(category => ({ category, posts: posts.filter(p => p.category === category) }))
}

// Kotva pro nadpis nebo kategorii: „Co je DUZP?“ → co-je-duzp
export function anchorId(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function lastModified(post: Post): string {
  return post.updated ?? post.published
}

export function wordCount(post: Post): number {
  const fromBlocks = post.blocks
    .map(b => {
      if (b.t === 'ul' || b.t === 'ol') return b.items.join(' ')
      if (b.t === 'table') return `${b.caption} ${b.headers.join(' ')} ${b.rows.flat().join(' ')}`
      if (b.t === 'tip' || b.t === 'template') return `${b.title} ${b.text}`
      if (b.t === 'faq') return b.items.map(i => `${i.q} ${i.a}`).join(' ')
      if (b.t === 'figure') return b.caption ?? ''
      if (b.t === 'downloads') return `${b.title} ${b.items.map(i => i.label).join(' ')}`
      if (b.t === 'tool') return ''
      return b.text
    })
  // Počítá se text, který se u článku opravdu zobrazí: nadpis, odpověď, bloky a seznam zdrojů
  // (bez drobečkové navigace, obsahu článku a navazujících odkazů).
  const sources = (post.sources ?? []).map(source => `${source.title} ${source.detail}`)
  return [post.title, post.answer ?? '', ...fromBlocks, ...sources]
    .map(stripInline)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
}

export function readingMinutes(post: Post): number {
  return Math.max(2, Math.round(wordCount(post) / 190))
}

const MONTHS = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince']

export function formatBlogDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d}. ${MONTHS[m - 1]} ${y}`
}
