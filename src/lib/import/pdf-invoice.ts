import { cleanDic, cleanIco, cleanText, parseDate, parseNumber } from './parse-utils'

// Heuristické čtení textu z PDF faktury (třeba z iDokladu). Nic nedomýšlí: co se nepodaří najít,
// zůstane prázdné a uživatel to doplní ručně. Funguje jen na PDF s textovou vrstvou, OCR tu není.

export interface PdfInvoiceFields {
  invoice_number?: string
  issue_date?: string
  due_date?: string
  client_name?: string
  client_ico?: string
  client_dic?: string
  subtotal?: number
  vat_amount?: number
  total?: number
  currency?: string
  variable_symbol?: string
}

export interface PdfParseResult {
  // false = PDF bez textové vrstvy (sken), nic se nepřečetlo
  hasText: boolean
  fields: PdfInvoiceFields
}

export interface PdfParseOptions {
  // IČO uživatele: podle něj poznáme, který z údajů patří dodavateli, ne odběrateli
  ownIco?: string
}

// Bez diakritiky, velikost písmen zůstává (hodnoty jako „FV-2026-0017“ se berou tak, jak jsou); porovnání jsou nezávislá na velikosti.
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')

// Kontrolní součet IČO (modulo 11). Slouží jen jako nápověda, neodmítá nic.
export function isValidCzIco(ico: string): boolean {
  if (!/^\d{8}$/.test(ico)) return false
  let sum = 0
  for (let i = 0; i < 7; i++) sum += Number(ico[i]) * (8 - i)
  const r = sum % 11
  const check = r === 0 ? 1 : r === 1 ? 0 : 11 - r
  return check === Number(ico[7])
}

const AMT = String.raw`-?\d{1,3}(?:[ \u00a0]\d{3})*(?:[.,]\d{1,2})?|-?\d+(?:[.,]\d{1,2})?`
const CUR = String.raw`(kc|czk|eur|usd|gbp|pln|€|\$|£|zl)`
const DATE = String.raw`(\d{1,2}\s*\.\s*\d{1,2}\s*\.\s*\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})`

const CURRENCY_CODE: Record<string, string> = { kc: 'CZK', czk: 'CZK', eur: 'EUR', '€': 'EUR', usd: 'USD', '$': 'USD', gbp: 'GBP', '£': 'GBP', pln: 'PLN', zl: 'PLN' }
const currencyOf = (s: string | undefined) => (s ? CURRENCY_CODE[s.toLowerCase()] : undefined)

function findInvoiceNumber(lines: string[], flat: string): string | undefined {
  const clean = (v: string | undefined) => {
    const s = v?.replace(/[.,;:]+$/, '')
    return s && /\d/.test(s) && s.length >= 2 && s.length <= 40 ? s : undefined
  }
  const explicit = flat.match(/(?:faktura|danovy doklad|invoice|zalohova faktura|doklad)[^\n]{0,40}?(?:\bc\.|\bcislo|\bno\.?|\bnumber|#)\s*:?\s*([a-z0-9][a-z0-9\-/_.]*)/i)
    ?? flat.match(/(?:cislo (?:faktury|dokladu)|invoice (?:no|number)\.?)\s*:?\s*\n?\s*([a-z0-9][a-z0-9\-/_.]*)/i)
  const found = clean(explicit?.[1])
  if (found) return found
  // Nadpis bez „č.“, např. „Faktura - daňový doklad 2026000042“ nebo „Faktura 2026-17 / Invoice“
  for (const line of lines.slice(0, 6)) {
    const m = line.match(/^(?:faktura|invoice|danovy doklad)(?:\s*[-–]\s*danovy doklad)?\s+([0-9][a-z0-9\-/_.]*)/i)
    const v = clean(m?.[1])
    if (v) return v
  }
  return undefined
}

function findDate(flat: string, label: string): string | undefined {
  const m = flat.match(new RegExp(`(?:${label})[ \\t]*[:.]?[ \\t]*\\n?[ \\t]*${DATE}`, 'i'))
  return m ? parseDate(m[1].replace(/\s+/g, '')) ?? undefined : undefined
}

function amountAfter(re: RegExp, flat: string): { value: number; currency?: string }[] {
  const out: { value: number; currency?: string }[] = []
  for (const m of flat.matchAll(re)) {
    const value = parseNumber(m[1])
    if (value != null) out.push({ value, currency: currencyOf(m[2]) })
  }
  return out
}

function findTotal(flat: string): { value: number; currency?: string } | undefined {
  const strong = amountAfter(new RegExp(String.raw`^[ \t]*(?:celkem k uhrade|celkem k zaplaceni|k uhrade|k zaplaceni|celkova castka k uhrade|total due|amount due|grand total)[ \t]*(?:\([^)\n]*\))?[ \t]*:?[ \t]*(${AMT})[ \t]*${CUR}?`, 'gim'), flat)
  if (strong.length) return strong[0]
  const weak = amountAfter(new RegExp(String.raw`^[ \t]*(?:celkem|celkova castka|celkova cena|total)(?: s dph| vcetne dph| incl\.? vat)?[ \t]*:?[ \t]*(${AMT})[ \t]*${CUR}?`, 'gim'), flat)
  // Poslední „Celkem“ v dokumentu je zpravidla součet celé faktury
  return weak.length ? weak[weak.length - 1] : undefined
}

function findCurrency(flat: string, fromTotal?: string): string | undefined {
  if (fromTotal) return fromTotal
  const seen = new Set<string>()
  for (const m of flat.matchAll(/\b(kc|czk|eur|usd|gbp|pln)\b|[€$£]/gi)) {
    const code = currencyOf(m[1] ?? m[0])
    if (code) seen.add(code)
  }
  return seen.size === 1 ? [...seen][0] : undefined
}

const CLIENT_HEADING = /^(?:odberatel|prijemce|customer|bill to|fakturovano|kupujici|objednatel)\b/i
const SUPPLIER_HEADING = /^(?:dodavatel|vystavitel|supplier|seller|prodavajici|issued by)\b/i
// Řádky, kterými blok adresy odběratele končí
const BLOCK_END = /^(?:datum|variabilni|zpusob|forma|bankovni|ucet|iban|swift|popis|oznaceni|polozka|mnozstvi|konstantni|splatnost|issue|due|description|faktura|invoice|objednavka|cislo|date|payment|specificky|dodaci)/i

function headingParts(folded: string, re: RegExp): { is: boolean; inline?: string } {
  if (!re.test(folded)) return { is: false }
  // Nadpis je celý řádek („Odběratel“, „Odběratel / Customer“) nebo „Odběratel: Název“. Věta jako „Dodavatel není plátcem DPH.“ nadpis není.
  const m = folded.match(/^[a-z ]+?(?:\s*\/\s*[a-z ]+)?\s*(?::\s*(.*))?$/i)
  if (!m || folded.length > 40 && !m[1]) return { is: false }
  if (!m[1] && /\b(neni|je|jsou|platce|dph\.)\b/i.test(folded)) return { is: false }
  return { is: true, inline: m[1]?.trim() || undefined }
}

const ICO_RE = /\b(?:ico|ic|identifikacni cislo)\s*[:.]?\s*(\d{8})\b/i
const DIC_RE = /\b(?:dic|vat\s*(?:id|no\.?|number)?|ust-?idnr\.?|ic dph)\s*[:.]?\s*([a-z]{2}\s?[a-z0-9]{8,12})\b/i

function findClient(original: string[], folded: string[], ownIco?: string): { name?: string; ico?: string; dic?: string } {
  let start = -1
  let inline: string | undefined
  for (let i = 0; i < folded.length; i++) {
    const h = headingParts(folded[i], CLIENT_HEADING)
    if (h.is) { start = i; inline = h.inline; break }
  }
  if (start < 0) return {}
  const block: { o: string; f: string }[] = []
  if (inline) block.push({ o: original[start].replace(/^[^:]*:\s*/, ''), f: inline })
  for (let i = start + 1; i < folded.length && block.length < 8; i++) {
    if (SUPPLIER_HEADING.test(folded[i]) && headingParts(folded[i], SUPPLIER_HEADING).is) break
    if (CLIENT_HEADING.test(folded[i]) && headingParts(folded[i], CLIENT_HEADING).is) break
    if (BLOCK_END.test(folded[i])) break
    block.push({ o: original[i], f: folded[i] })
  }
  const text = block.map(b => b.f).join('\n')
  const ico = cleanIco(text.match(ICO_RE)?.[1])
  // Blok s IČO uživatele je jeho vlastní údaj (sloupce se v textu promíchaly), tak z něj nic nebereme.
  if (ownIco && ico === ownIco) return {}
  const dicRaw = text.match(DIC_RE)?.[1]
  const first = block.find(b => b.o.length > 1 && !ICO_RE.test(b.f) && !DIC_RE.test(b.f) && !/^\d+$/.test(b.f))
  return { name: cleanText(first?.o, 200), ico, dic: cleanDic(dicRaw) }
}

export function parsePdfInvoiceText(text: string, options: PdfParseOptions = {}): PdfParseResult {
  const original = text.split(/\r?\n/).map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean)
  const hasText = original.join('').replace(/\s/g, '').length >= 20
  if (!hasText) return { hasText: false, fields: {} }
  const folded = original.map(fold)
  const flat = folded.join('\n')

  const total = findTotal(flat)
  const client = findClient(original, folded, options.ownIco)
  const vs = flat.match(/(?:variabilni symbol|variable symbol|var\.? ?symbol|\bvs)\s*[:.]?\s*\n?\s*(\d{1,10})\b/i)?.[1]

  const fields: PdfInvoiceFields = {
    invoice_number: findInvoiceNumber(folded, flat),
    issue_date: findDate(flat, 'datum vystaveni(?: faktury)?|vystaveno|date of issue|issue date|invoice date'),
    due_date: findDate(flat, 'datum splatnosti|splatnost|splatno|due date|payment due'),
    client_name: client.name,
    client_ico: client.ico,
    client_dic: client.dic,
    total: total?.value,
    currency: findCurrency(flat, total?.currency),
    variable_symbol: vs,
  }

  // Základ a DPH bereme jen tehdy, když spolu s celkem sedí. Jinak je raději necháme prázdné.
  const sumOf = (re: RegExp) => {
    const list = amountAfter(re, flat)
    return list.length ? Math.round(list.reduce((s, a) => s + a.value, 0) * 100) / 100 : undefined
  }
  const net = sumOf(new RegExp(String.raw`^[ \t]*(?:zaklad dane|celkem bez dph|cena bez dph|subtotal|net amount)[ \t]*(?:\d{1,2}[ \t]*%)?[ \t]*:?[ \t]*(${AMT})[ \t]*${CUR}?`, 'gim'))
  const vat = sumOf(new RegExp(String.raw`^[ \t]*(?:dph|vat|mwst)[ \t]*(?:\d{1,2}[ \t]*%)?[ \t]*:?[ \t]*(${AMT})[ \t]*${CUR}?`, 'gim'))
  if (net != null && vat != null && total && Math.abs(net + vat - total.value) <= 0.05) {
    fields.subtotal = net
    fields.vat_amount = vat
  }

  for (const k of Object.keys(fields) as (keyof PdfInvoiceFields)[]) if (fields[k] === undefined) delete fields[k]
  return { hasText: true, fields }
}
