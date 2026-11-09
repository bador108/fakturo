// Parsing of decimal numbers typed on a phone. Czech keyboards produce "1500,50",
// English ones "1500.50"; people also paste "1 500,50" or "1.500,50".
// Returns null for text that is not a number, so the caller keeps the last valid value.
export function parseDecimal(text: string): number | null {
  let s = text.trim().replace(/[\s\u00a0\u202f']/g, '')
  if (s === '') return 0
  const negative = s.startsWith('-')
  if (negative) s = s.slice(1)
  const comma = s.lastIndexOf(',')
  const dot = s.lastIndexOf('.')
  if (comma !== -1 && dot !== -1) {
    // The separator that comes last is the decimal one, the other groups thousands.
    const decimal = comma > dot ? ',' : '.'
    const group = decimal === ',' ? '.' : ','
    s = s.split(group).join('')
    if (decimal === ',') s = s.replace(',', '.')
  } else if (comma !== -1) {
    if (s.indexOf(',') !== comma) return null
    s = s.replace(',', '.')
  } else if (dot !== -1 && s.indexOf('.') !== dot) {
    return null
  }
  if (!/^\d*\.?\d*$/.test(s) || s === '.' ) return null
  const value = Number(s)
  if (!Number.isFinite(value)) return null
  return negative ? -value : value
}

// Text shown in the field for a stored number, in the page's decimal style.
export function formatDecimalInput(value: number | string | null | undefined, decimalSeparator: ',' | '.'): string {
  if (value === null || value === undefined || value === '') return ''
  const n = Number(value)
  if (!Number.isFinite(n)) return ''
  const text = String(n)
  return decimalSeparator === ',' ? text.replace('.', ',') : text
}
