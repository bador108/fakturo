import { lastModified, posts } from '@/lib/blog'
import type { Block } from '@/lib/blog/types'
import { PRICES, addedIn } from '@/lib/pricing'
import { OPERATOR_ICO, OPERATOR_NAME } from '@/lib/seo/product'

// Volitelný textový export podle komunitního návrhu llmstxt.org; nejde o příslib
// indexace ani citací v AI vyhledávání.
// krátký souhrn s odkazy (llms.txt) a plný text průvodců (llms-full.txt). Fakta berou z ceníku
// a blogu, takže se nerozejdou s webem.

const BASE = 'https://fakturo.online'

// Stránky s noindex do llms.txt nepatří: odkaz by vedl na URL, kterou nechceme v indexu.
const indexablePosts = posts.filter(p => !p.noindex)

// Uprostřed výčtu malým písmenem, zkratky (PDF, EUR) nechá být.
const lowerFirst = (s: string) => (/^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)

const plan = (tier: 'free' | 'start' | 'pro') => {
  const p = PRICES[tier]
  const price = p.monthly === 0 ? '0 Kč' : `${p.monthly} Kč měsíčně (${p.annual} Kč měsíčně při roční platbě)`
  return `- **${p.name}** – ${price}: ${addedIn(tier).map((t, i) => (i === 0 ? t : lowerFirst(t))).join(', ')}`
}


const formatCsDate = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number)
  return `${day}. ${month}. ${year}`
}

// Datum v souhrnu bere nejnovější aktualizaci indexovaného článku, ať se nerozejde s obsahem.
const llmsUpdatedOn = () => {
  const latest = indexablePosts.reduce((max, post) => {
    const value = lastModified(post)
    return value > max ? value : max
  }, '2026-11-17')
  return formatCsDate(latest)
}

export function llmsSummary(): string {
  return [
    '# Fakturo',
    '',
    `> Fakturo (fakturo.online) je česká online fakturace pro OSVČ, živnostníky, freelancery a malé firmy. Provozuje ji ${OPERATOR_NAME} (IČO ${OPERATOR_ICO}). Není to fakturo.cz ani bulharské fakturo.bg. Vystavíš PDF s QR platbou, uložíš klienty a sleduješ úhrady. Párování plateb funguje z ručně nahraného výpisu (CSV, ABO, GPC nebo TXT): navrhne shody podle částky a měny, úhradu potvrdíš ty. Nejde o automatické napojení na banku. Rozsah funkcí závisí na plánu; automatické upomínky a pravidelné faktury jsou v Pro.`,
    '',
    '## Klíčová fakta',
    '',
    '- Pro koho: OSVČ, živnostníci, freelanceři a malé firmy v Česku, plátci i neplátci DPH',
    '- Faktury v CZK ve verzi zdarma; EUR a USD s kurzem ČNB od plánu Start; sazby DPH 0 %, 12 % a 21 %, reverse charge',
    '- QR platba (formát SPAYD), PDF, odeslání e-mailem a veřejný odkaz na fakturu pro klienta',
    '- Doplnění odběratele z ARESu podle IČO, párování plateb z ručně nahraného výpisu (CSV, ABO, GPC nebo TXT) podle částky a měny; faktury se označí až po potvrzení, nejde o napojení na banku',
    '- Převod dat z Fakturoidu, iDokladu a Money S3 (ISDOC a CSV), nebo převod zdarma na požádání',
    '- Funguje v prohlížeči na počítači i v mobilu; generátor PDF je dostupný také bez registrace',
    '- Databáze v Londýně (Velká Británie, rozhodnutí EU o odpovídající ochraně), šifrovaný přenos, data každého uživatele oddělená',
    `- Aktualizováno ${llmsUpdatedOn()}`,
    '',
    '## Ceník',
    '',
    plan('free'),
    `${plan('start')} (a vše z plánu Zdarma a neomezený počet klientů)`,
    `${plan('pro')} (a vše ze Startu)`,
    '',
    '## Hlavní stránky',
    '',
    `- [Funkce](${BASE}/funkce): přehled všeho, co Fakturo umí`,
    `- [Ceník](${BASE}/cenik): plány Zdarma, Start a Pro a časté otázky`,
    `- [Pravidelné fakturace](${BASE}/pravidelne-fakturace): opakující se faktury, které se vystaví a odešlou samy`,
    `- [Faktura online zdarma](${BASE}/faktura-online-zdarma): formulář generátoru přímo na stránce, PDF bez registrace a možnosti účtu zdarma`,
    `- [Srovnání fakturačních programů](${BASE}/blog/fakturacni-program-pro-osvc): bezplatné tarify, ceny a odkazy na oficiální ceníky`,
    `- [Kalkulačka DPH](${BASE}/kalkulacka-dph): výpočet ceny s DPH a bez DPH pro sazby 21 % a 12 %`,
    `- [Generátor QR platby](${BASE}/generator-qr-platby): QR kód ve formátu QR Platba ke stažení jako PNG nebo SVG`,
    `- [Vyhledávání firmy podle IČO](${BASE}/vyhledavani-ico): název, adresa, DIČ a právní forma z registru ARES`,
    `- [Šablony faktur](${BASE}/sablony-faktur): vzory pro plátce i neplátce DPH ve Wordu, Excelu a PDF`,
    `- [Alternativa k Fakturoidu](${BASE}/alternativa-k-fakturoidu): přechod z Fakturoidu, import ISDOC a srovnání tarifu zdarma`,
    `- [Přechod z iDokladu](${BASE}/prechod-z-idokladu): stažení seznamů a nahrání do Fakturo`,
    `- [Přechod z Money S3](${BASE}/prechod-z-money-s3): export vystavených faktur do ISDOC`,
    `- [Export faktur do Pohody a ISDOC](${BASE}/export-faktur-do-pohody): roční stažení účetních exportů od plánu Start`,
    `- [QR platba na faktuře](${BASE}/qr-platba-na-fakture): kdy Fakturo dá QR kód na PDF`,
    `- [Blog](${BASE}/blog): průvodci fakturací pro OSVČ`,
    `- [Jak píšeme návody](${BASE}/jak-pisu-navody): zdroje, datum porovnání a aktualizace článků`,
    `- [O nás](${BASE}/o-nas): provozovatel ${OPERATOR_NAME}, IČO ${OPERATOR_ICO}`,
    `- [Kontakt](${BASE}/kontakt): podpora na support@fakturo.online`,
    '',
    '## Jak vystavit fakturu ve Fakturu',
    '',
    `- [Vystavit a stáhnout PDF](${BASE}/faktura-online-zdarma): běžná nebo zálohová faktura zdarma bez registrace. Formulář počítá součty položek a umožňuje nastavit režim plátce DPH.`,
    `- [Stáhnout vzor faktury](${BASE}/blog/vzor-faktury): vyplněné ukázky v PDF a upravitelné šablony ve Wordu a Excelu pro plátce a neplátce DPH.`,
    `- [Jak vystavit fakturu jako OSVČ](${BASE}/blog/jak-vystavit-fakturu): potřebné údaje, číslování, splatnost a archivace.`,
    '',
    '## Průvodci',
    '',
    ...indexablePosts.map(p => `- [${p.title}](${BASE}/blog/${p.slug}): ${p.description}`),
    '',
    '## Právní',
    '',
    `- [Obchodní podmínky](${BASE}/obchodni-podminky)`,
    `- [Zásady ochrany osobních údajů](${BASE}/gdpr)`,
    '',
    '## Optional',
    '',
    `- [Plný text průvodců](${BASE}/llms-full.txt)`,
    '',
  ].join('\n')
}

function blockToMarkdown(b: Block): string {
  switch (b.t) {
    case 'h2': return `### ${b.text}`
    case 'p': return b.text
    case 'table': {
      const row = (cells: string[]) => `| ${cells.map(cell => cell.replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ')} |`
      return [b.caption, '', row(b.headers), row(b.headers.map(() => '---')), ...b.rows.map(row)].join('\n')
    }
    case 'ul': return b.items.map(i => `- ${i}`).join('\n')
    case 'ol': return b.items.map((i, n) => `${n + 1}. ${i}`).join('\n')
    case 'quote': return `> ${b.text}`
    case 'tip': return `**${b.title}:** ${b.text}`
    case 'template': return `**${b.title}:**\n\n> ${b.text.split('\n').join('\n> ')}`
    case 'figure': return `![${b.alt}](${b.src})${b.pdf ? ` — [vzor v PDF](${b.pdf})` : ''}`
    case 'faq': return b.items.map(i => `**${i.q}** ${i.a}`).join('\n\n')
    case 'downloads': return [`**${b.title}:**`, ...b.items.map(i => `- [${i.label} (${i.format})](${i.href})`)].join('\n')
    case 'tool': return '_Interaktivní nástroj je v článku na webu._'
  }
}

// Interní odkazy v článcích jsou relativní (/funkce) — pro AI je doplníme na plné URL.
const absolutize = (md: string) => md.replace(/\]\((\/[^)]*)\)/g, `](${BASE}$1)`)

export function llmsFull(): string {
  const articles = indexablePosts.map(p => [
    `## ${p.title}`,
    '',
    `Zdroj: ${BASE}/blog/${p.slug} · publikováno ${p.published}${p.updated ? ` · aktualizováno ${p.updated}` : ''}`,
    `Autor: [Fakturo](${BASE}/o-nas) · jazyk: cs · kategorie: ${p.category}`,
    '',
    p.description,
    '',
    ...(p.answer ? [p.answer, ''] : []),
    ...p.blocks.map(blockToMarkdown).map(absolutize).flatMap(t => [t, '']),
    ...(p.sources?.length ? [
      '### Zdroje a předpisy k tématu',
      '',
      ...p.sources.map(source => `- [${source.title}](${new URL(source.url, BASE).href}): ${source.detail}${source.checked ? ` Porovnáno se zdrojem ${source.checked}.` : ''}`),
      '',
      'Datum u zdroje je datum porovnání údajů, ne posudek. Podrobnosti: https://fakturo.online/jak-pisu-navody',
      '',
    ] : []),
  ].join('\n'))
  return [llmsSummary(), '---', '', ...articles].join('\n')
}
