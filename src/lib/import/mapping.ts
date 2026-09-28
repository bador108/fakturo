import type { CsvTable } from './csv'
import type { ImportInvoice, ImportParty } from './types'
import { cleanDic, cleanIco, cleanText, parseDate, parseNumber, snapVatRate } from './parse-utils'

// Přiřazení sloupců CSV k polím Fakturo. Názvy sloupců se v exportech liší (Fakturoid, iDoklad,
// Excel), proto je odhadujeme podle synonym a uživatel je může v náhledu opravit.

export type CsvKind = 'clients' | 'invoices'

export interface FieldDef {
  key: string
  label: string
  required?: boolean
  synonyms: string[]
}

export const CLIENT_FIELDS: FieldDef[] = [
  { key: 'name', label: 'Název / jméno', required: true, synonyms: ['nazev', 'nazev firmy', 'obchodni jmeno', 'firma', 'jmeno', 'nazev subjektu', 'odberatel', 'kontakt', 'name', 'company', 'company name'] },
  { key: 'ico', label: 'IČO', synonyms: ['ico', 'ic', 'identifikacni cislo', 'reg no', 'registration number', 'company number', 'company id'] },
  { key: 'dic', label: 'DIČ', synonyms: ['dic', 'vat', 'vat id', 'vat number', 'danove identifikacni cislo', 'ic dph'] },
  { key: 'email', label: 'E-mail', synonyms: ['email', 'e mail', 'mail', 'fakturacni email', 'email pro faktury'] },
  { key: 'phone', label: 'Telefon', synonyms: ['telefon', 'tel', 'phone', 'mobil', 'mobile'] },
  { key: 'address', label: 'Ulice', synonyms: ['ulice', 'adresa', 'ulice a cislo', 'street', 'address', 'fakturacni ulice'] },
  { key: 'city', label: 'Město', synonyms: ['mesto', 'obec', 'city', 'fakturacni mesto'] },
  { key: 'zip', label: 'PSČ', synonyms: ['psc', 'zip', 'postal code', 'postcode', 'fakturacni psc'] },
  { key: 'country', label: 'Země', synonyms: ['zeme', 'stat', 'country', 'kod zeme'] },
]

export const INVOICE_FIELDS: FieldDef[] = [
  { key: 'number', label: 'Číslo faktury', required: true, synonyms: ['cislo', 'cislo faktury', 'cislo dokladu', 'doklad', 'faktura', 'invoice number', 'number', 'cislo dokladu'] },
  { key: 'client', label: 'Odběratel', required: true, synonyms: ['odberatel', 'nazev odberatele', 'klient', 'zakaznik', 'kontakt', 'firma', 'partner', 'client', 'customer', 'subjekt'] },
  { key: 'client_ico', label: 'IČO odběratele', synonyms: ['ico', 'ic', 'ico odberatele', 'ic odberatele'] },
  { key: 'client_dic', label: 'DIČ odběratele', synonyms: ['dic', 'dic odberatele'] },
  { key: 'issue_date', label: 'Datum vystavení', required: true, synonyms: ['vystaveno', 'datum vystaveni', 'datum', 'issue date', 'issued', 'vystavena'] },
  { key: 'due_date', label: 'Splatnost', synonyms: ['splatnost', 'datum splatnosti', 'splatno', 'due date', 'due'] },
  { key: 'duzp', label: 'DUZP', synonyms: ['duzp', 'datum uskutecneni zdanitelneho plneni', 'zdanitelne plneni'] },
  { key: 'subtotal', label: 'Základ (bez DPH)', synonyms: ['zaklad', 'bez dph', 'castka bez dph', 'celkem bez dph', 'zaklad dph', 'subtotal', 'net'] },
  { key: 'total', label: 'Celkem', required: true, synonyms: ['celkem', 'celkem s dph', 'castka', 'k uhrade', 'castka celkem', 'total', 'amount', 'suma'] },
  { key: 'currency', label: 'Měna', synonyms: ['mena', 'currency'] },
  { key: 'variable_symbol', label: 'Variabilní symbol', synonyms: ['variabilni symbol', 'vs', 'var symbol'] },
  { key: 'paid', label: 'Uhrazeno / stav', synonyms: ['uhrazeno', 'zaplaceno', 'stav', 'stav uhrady', 'datum uhrady', 'uhrazena', 'paid', 'status'] },
  { key: 'description', label: 'Popis', synonyms: ['popis', 'predmet', 'text', 'description', 'poznamka'] },
]

export type Mapping = Record<string, number | -1>

const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

// Nejdřív přesná shoda názvu sloupce se synonymem, pak sloupec, který synonymum obsahuje.
export function guessMapping(headers: string[], fields: FieldDef[]): Mapping {
  const normalized = headers.map(norm)
  const used = new Set<number>()
  const mapping: Mapping = {}
  for (const pass of ['exact', 'contains'] as const) {
    for (const f of fields) {
      if (mapping[f.key] !== undefined && mapping[f.key] !== -1) continue
      const idx = normalized.findIndex((h, i) => !used.has(i) && f.synonyms.some(s =>
        pass === 'exact' ? h === s : h.includes(s) && s.length >= 3))
      mapping[f.key] = idx
      if (idx >= 0) used.add(idx)
    }
  }
  return mapping
}

// Faktury poznáme podle čísla dokladu a celkové částky, jinak jde o adresář kontaktů.
export function guessKind(table: CsvTable): CsvKind {
  const m = guessMapping(table.headers, INVOICE_FIELDS)
  return m.number >= 0 && m.total >= 0 && m.issue_date >= 0 ? 'invoices' : 'clients'
}

const cell = (row: string[], mapping: Mapping, key: string) => (mapping[key] >= 0 ? row[mapping[key]] ?? '' : '')

export function rowsToClients(table: CsvTable, mapping: Mapping): ImportParty[] {
  return table.rows.flatMap(row => {
    const name = cleanText(cell(row, mapping, 'name'), 200)
    if (!name) return []
    return [{
      name,
      ico: cleanIco(cell(row, mapping, 'ico')),
      dic: cleanDic(cell(row, mapping, 'dic')),
      email: cleanText(cell(row, mapping, 'email'), 200),
      phone: cleanText(cell(row, mapping, 'phone'), 50),
      address: cleanText(cell(row, mapping, 'address'), 200),
      city: cleanText(cell(row, mapping, 'city'), 100),
      zip: cleanText(cell(row, mapping, 'zip'), 20),
      country: cleanText(cell(row, mapping, 'country'), 2)?.toUpperCase(),
    }]
  })
}

const PAID_WORDS = /^(ano|yes|true|1|uhrazen\w*|zaplacen\w*|paid|x)$/i
const UNPAID_WORDS = /^(ne|no|false|0|neuhrazen\w*|nezaplacen\w*|unpaid|po splatnosti|odeslan\w*|vystaven\w*)$/i

function paidFrom(raw: string): boolean | null {
  const v = raw.trim()
  if (!v) return null
  if (PAID_WORDS.test(v) || parseDate(v)) return true // vyplněné datum úhrady = zaplaceno
  if (UNPAID_WORDS.test(v)) return false
  return null
}

// Seznam faktur z CSV nemá položky — vznikne faktura s jednou souhrnnou položkou.
export function rowsToInvoices(table: CsvTable, mapping: Mapping): ImportInvoice[] {
  return table.rows.flatMap(row => {
    const number = cleanText(cell(row, mapping, 'number'), 60)
    const client = cleanText(cell(row, mapping, 'client'), 200)
    const issue = parseDate(cell(row, mapping, 'issue_date'))
    const total = parseNumber(cell(row, mapping, 'total'))
    if (!number || !client || !issue || total == null) return []

    const subtotal = parseNumber(cell(row, mapping, 'subtotal'))
    const base = subtotal ?? total
    const rate = subtotal && subtotal !== 0 ? snapVatRate(((total - subtotal) / subtotal) * 100) : 0
    const currency = (cleanText(cell(row, mapping, 'currency'), 3) ?? 'CZK').toUpperCase().replace('KČ', 'CZK')

    return [{
      invoice_number: number,
      invoice_type: 'faktura' as const,
      issue_date: issue,
      due_date: parseDate(cell(row, mapping, 'due_date')) ?? issue,
      duzp: parseDate(cell(row, mapping, 'duzp')) ?? undefined,
      currency: /^[A-Z]{3}$/.test(currency) ? currency : 'CZK',
      vat_payer: rate > 0,
      variable_symbol: cleanText(cell(row, mapping, 'variable_symbol'), 20),
      client: { name: client, ico: cleanIco(cell(row, mapping, 'client_ico')), dic: cleanDic(cell(row, mapping, 'client_dic')) },
      items: [{
        description: cleanText(cell(row, mapping, 'description'), 500) ?? `Faktura ${number} (převedeno z předchozí aplikace)`,
        quantity: 1,
        unit_price: base,
        vat_rate: rate,
      }],
      subtotal: base,
      vat_amount: Math.round((total - base) * 100) / 100,
      total,
      paid: paidFrom(cell(row, mapping, 'paid')),
    }]
  })
}
