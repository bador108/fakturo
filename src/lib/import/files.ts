import { unzipSync } from 'fflate'
import { decodeText, parseCsv, type CsvTable } from './csv'
import { isIsdocXml, parseIsdoc } from './isdoc'
import type { ImportInvoice } from './types'

// Rozbalí a rozpozná nahrané soubory z exportu: ZIP (Fakturoid), ISDOC/ISDOCX (Money S3, Pohoda, iDoklad),
// XML a CSV. Všechno běží v prohlížeči, na server jdou až převedená data.

export interface ReadResult {
  invoices: ImportInvoice[]
  tables: CsvTable[]
  unsupported: string[]
  failed: string[]
}

const MAX_TOTAL_BYTES = 60 * 1024 * 1024
const MAX_ENTRIES = 5000

// XML si kódování říká v hlavičce (<?xml … encoding="windows-1250"?>) — Money S3 ho tak exportuje.
function decodeXml(bytes: Uint8Array): string {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 200))
  const enc = head.match(/encoding=["']([\w-]+)["']/i)?.[1]?.toLowerCase()
  if (enc && enc !== 'utf-8' && enc !== 'utf8') {
    try { return new TextDecoder(enc).decode(bytes) } catch { /* neznámé kódování → zkusí se UTF-8 */ }
  }
  return decodeText(bytes)
}

function handle(name: string, bytes: Uint8Array, out: ReadResult, depth = 0) {
  const lower = name.toLowerCase()
  const base = name.split('/').pop() ?? name
  if (base.startsWith('.') || lower.includes('__macosx/')) return

  if (lower.endsWith('.zip') || lower.endsWith('.isdocx')) {
    if (depth > 2) return
    let entries: Record<string, Uint8Array>
    try { entries = unzipSync(bytes) } catch { out.failed.push(base); return }
    const names = Object.keys(entries).slice(0, MAX_ENTRIES)
    for (const entry of names) {
      // V ISDOCX je vedle faktury i manifest a PDF — zajímá nás jen samotné ISDOC XML.
      if (lower.endsWith('.isdocx') && !/\.(isdoc|xml)$/i.test(entry)) continue
      if (/manifest\.xml$/i.test(entry)) continue
      handle(entry, entries[entry], out, depth + 1)
    }
    return
  }

  if (lower.endsWith('.isdoc') || lower.endsWith('.xml')) {
    const xml = decodeXml(bytes)
    if (!isIsdocXml(xml)) { out.unsupported.push(base); return }
    const invoice = parseIsdoc(xml)
    if (invoice) out.invoices.push(invoice)
    else out.failed.push(base)
    return
  }

  if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
    const table = parseCsv(decodeText(bytes), base)
    if (table) out.tables.push(table)
    else out.failed.push(base)
    return
  }

  if (!/\.(pdf|png|jpe?g)$/i.test(lower)) out.unsupported.push(base)
}

export async function readImportFiles(files: File[]): Promise<ReadResult> {
  const out: ReadResult = { invoices: [], tables: [], unsupported: [], failed: [] }
  let total = 0
  for (const file of files) {
    total += file.size
    if (total > MAX_TOTAL_BYTES) { out.failed.push(`${file.name} (víc než 60 MB dohromady)`); break }
    handle(file.name, new Uint8Array(await file.arrayBuffer()), out)
  }
  return out
}
