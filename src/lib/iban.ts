// Kontrola IBAN (ISO 13616) a převod českého čísla účtu na IBAN.
// Váhy modulo 11 pro předčíslí a číslo účtu bere vyhláška ČNB č. 169/2011 Sb.

const ACCOUNT_WEIGHTS = [6, 3, 7, 9, 10, 5, 8, 4, 2, 1]
const PREFIX_WEIGHTS = [10, 5, 8, 4, 2, 1]

export type CzechAccount = { prefix: string; number: string; bank: string }

export function compactAccount(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase()
}

export function mod97(numeric: string): number {
  let rest = 0
  for (let i = 0; i < numeric.length; i += 7) {
    rest = Number(`${rest}${numeric.slice(i, i + 7)}`) % 97
  }
  return rest
}

function modulo11(digits: string, weights: number[]): boolean {
  if (!/^\d+$/.test(digits)) return false
  const padded = digits.padStart(weights.length, '0')
  if (padded.length !== weights.length) return false
  const sum = [...padded].reduce((total, digit, index) => total + Number(digit) * weights[index], 0)
  return sum % 11 === 0
}

export function parseCzechAccount(input: string): CzechAccount | null {
  const raw = input.replace(/\s+/g, '')
  const match = raw.match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/)
  if (!match) return null
  return { prefix: match[1] ?? '0', number: match[2], bank: match[3] }
}

export function validateCzechAccount(account: CzechAccount): boolean {
  return modulo11(account.prefix, PREFIX_WEIGHTS) && modulo11(account.number, ACCOUNT_WEIGHTS)
}

export function formatIban(iban: string): string {
  return compactAccount(iban).replace(/(.{4})/g, '$1 ').trim()
}

export function validateIban(iban: string): string | null {
  const compact = compactAccount(iban)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(compact)) return null
  if (compact.length < 15 || compact.length > 34) return null
  const rearranged = compact.slice(4) + compact.slice(0, 4)
  const numeric = rearranged.replace(/[A-Z]/g, char => String(char.charCodeAt(0) - 55))
  return mod97(numeric) === 1 ? compact : null
}

export function czechAccountToIban(account: CzechAccount): string | null {
  if (!validateCzechAccount(account)) return null
  const bban = `${account.bank}${account.prefix.padStart(6, '0')}${account.number.padStart(10, '0')}`
  const check = 98 - mod97(`${bban}123500`)
  return `CZ${String(check).padStart(2, '0')}${bban}`
}

export function accountToIban(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  const iban = validateIban(trimmed)
  if (iban) return iban
  const account = parseCzechAccount(trimmed)
  return account ? czechAccountToIban(account) : null
}

export function accountInputError(input: string): 'empty' | 'format' | 'checksum' | null {
  const trimmed = input.trim()
  if (!trimmed) return 'empty'
  if (accountToIban(trimmed)) return null
  if (/^[A-Za-z]{2}/.test(trimmed.replace(/\s/g, ''))) return 'checksum'
  if (parseCzechAccount(trimmed)) return 'checksum'
  return 'format'
}
