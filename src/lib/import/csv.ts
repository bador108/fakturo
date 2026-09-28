// CSV z českých aplikací: oddělovač bývá středník, kódování UTF-8 (často s BOM) nebo Windows-1250.

export interface CsvTable {
  fileName: string
  headers: string[]
  rows: string[][]
}

export function decodeText(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, '')
  } catch {
    return new TextDecoder('windows-1250').decode(bytes)
  }
}

// Oddělovač podle prvního řádku (mimo uvozovky): nejčastější z ; , a tabulátoru.
function detectDelimiter(text: string): string {
  const newline = text.search(/\r?\n/)
  const firstLine = newline === -1 ? text : text.slice(0, newline)
  const counts: Record<string, number> = { ';': 0, ',': 0, '\t': 0 }
  let quoted = false
  for (const ch of firstLine) {
    if (ch === '"') quoted = !quoted
    else if (!quoted && ch in counts) counts[ch]++
  }
  const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
  return count > 0 ? best : ';'
}

export function parseCsv(text: string, fileName: string): CsvTable | null {
  const delimiter = detectDelimiter(text)
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') {
      quoted = true
    } else if (ch === delimiter) {
      row.push(field); field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.some(c => c.trim())) rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  row.push(field)
  if (row.some(c => c.trim())) rows.push(row)

  if (rows.length < 2) return null
  const headers = rows[0].map(h => h.trim())
  return { fileName, headers, rows: rows.slice(1).map(r => headers.map((_, i) => (r[i] ?? '').trim())) }
}
