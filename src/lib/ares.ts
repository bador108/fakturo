export type AresCompany = {
  ico: string
  name: string
  address: string
  city: string
  zip: string
  dic: string
  legalForm: string
}

export type AresError = 'invalid' | 'not_found' | 'unavailable'
export type AresResult = { ok: true; company: AresCompany } | { ok: false; error: AresError }

type CacheEntry = { at: number; result: AresResult }
export type AresCache = { get(ico: string): CacheEntry | undefined; set(ico: string, entry: CacheEntry): void }

const SUCCESS_TTL = 24 * 60 * 60 * 1000
const NOT_FOUND_TTL = 5 * 60 * 1000
const ARES_URL = 'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty'
const TIMEOUT_MS = 8_000

// Číselník právních forem (ČSÚ). Neznámý kód se vypíše číslem, aby se údaj neztratil.
const LEGAL_FORMS: Record<string, string> = {
  '101': 'Fyzická osoba podnikající dle živnostenského zákona nezapsaná v obchodním rejstříku',
  '102': 'Fyzická osoba podnikající dle živnostenského zákona zapsaná v obchodním rejstříku',
  '105': 'Fyzická osoba podnikající dle jiných zákonů než živnostenského a zákona o zemědělství nezapsaná v obchodním rejstříku',
  '106': 'Fyzická osoba podnikající dle jiných zákonů než živnostenského a zákona o zemědělství zapsaná v obchodním rejstříku',
  '107': 'Zemědělský podnikatel – fyzická osoba nezapsaná v obchodním rejstříku',
  '108': 'Zemědělský podnikatel – fyzická osoba zapsaná v obchodním rejstříku',
  '111': 'Veřejná obchodní společnost',
  '112': 'Společnost s ručením omezeným',
  '113': 'Společnost komanditní',
  '117': 'Nadace',
  '118': 'Nadační fond',
  '121': 'Akciová společnost',
  '141': 'Obecně prospěšná společnost',
  '145': 'Společenství vlastníků jednotek',
  '161': 'Ústav',
  '205': 'Družstvo',
  '301': 'Státní podnik',
  '325': 'Organizační složka státu',
  '331': 'Příspěvková organizace',
  '352': 'Státní příspěvková organizace zřízená ministerstvem',
  '381': 'Státní fond',
  '421': 'Odštěpný závod zahraniční právnické osoby',
  '422': 'Organizační složka zahraničního nadačního fondu',
  '424': 'Zahraniční fyzická osoba',
  '601': 'Vysoká škola',
  '641': 'Školská právnická osoba',
  '661': 'Veřejná výzkumná instituce',
  '703': 'Obec',
  '704': 'Kraj',
  '706': 'Spolek',
  '707': 'Dobrovolný svazek obcí',
  '721': 'Příspěvková organizace zřízená územním samosprávným celkem',
  '736': 'Pobočný spolek',
  '745': 'Církevní organizace',
  '751': 'Odštěpný závod',
  '801': 'Obec nebo městská část hlavního města Prahy',
  '804': 'Kraj a hlavní město Praha',
  '805': 'Městská část, městský obvod',
  '931': 'Evropská společnost',
  '932': 'Evropské hospodářské zájmové sdružení',
  '933': 'Evropská družstevní společnost',
}

const memory = new Map<string, CacheEntry>()
const MAX_MEMORY = 500

export const memoryCache: AresCache = {
  get(ico) { return memory.get(ico) },
  set(ico, entry) {
    if (memory.size >= MAX_MEMORY) {
      const first = memory.keys().next().value
      if (first) memory.delete(first)
    }
    memory.set(ico, entry)
  },
}

export function normalizeIco(input: string): string | null {
  const digits = input.replace(/\s/g, '')
  if (!/^\d{6,8}$/.test(digits)) return null
  return digits.padStart(8, '0')
}

export function icoChecksumValid(ico: string): boolean {
  if (!/^\d{8}$/.test(ico)) return false
  const weights = [8, 7, 6, 5, 4, 3, 2]
  const sum = weights.reduce((total, weight, index) => total + Number(ico[index]) * weight, 0)
  const remainder = sum % 11
  const check = remainder === 0 ? 1 : remainder === 1 ? 0 : 11 - remainder
  return check === Number(ico[7])
}

export function legalFormName(code: string | undefined | null): string {
  if (!code) return ''
  const key = String(code)
  return LEGAL_FORMS[key] ?? (key ? `Právní forma ${key}` : '')
}

function formatZip(psc: unknown): string {
  const digits = String(psc ?? '').replace(/\D/g, '')
  if (digits.length === 5) return `${digits.slice(0, 3)} ${digits.slice(3)}`
  return String(psc ?? '')
}

function streetAddress(sidlo: Record<string, unknown> | undefined): string {
  if (!sidlo) return ''
  const street = typeof sidlo.nazevUlice === 'string' ? sidlo.nazevUlice : ''
  const house = sidlo.cisloDomovni != null && String(sidlo.cisloDomovni) !== '' ? String(sidlo.cisloDomovni) : ''
  const orient = sidlo.cisloOrientacni != null && String(sidlo.cisloOrientacni) !== '' ? String(sidlo.cisloOrientacni) : ''
  const number = [house, orient].filter(Boolean).join('/')
  if (street) return [street, number].filter(Boolean).join(' ')
  return number
}

export function parseAresPayload(data: unknown, ico: string): AresCompany | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const record = data as Record<string, unknown>
  const name = typeof record.obchodniJmeno === 'string' ? record.obchodniJmeno.trim() : ''
  if (!name) return null
  const sidlo = record.sidlo && typeof record.sidlo === 'object' && !Array.isArray(record.sidlo)
    ? record.sidlo as Record<string, unknown>
    : undefined
  const city = typeof sidlo?.nazevObce === 'string' ? sidlo.nazevObce : ''
  const address = streetAddress(sidlo)
  return {
    ico,
    name,
    address,
    city,
    zip: formatZip(sidlo?.psc),
    dic: typeof record.dic === 'string' ? record.dic : '',
    legalForm: legalFormName(typeof record.pravniForma === 'string' || typeof record.pravniForma === 'number' ? String(record.pravniForma) : ''),
  }
}

function ttlFor(result: AresResult): number {
  if (result.ok) return SUCCESS_TTL
  return result.error === 'not_found' ? NOT_FOUND_TTL : 0
}

export async function lookupAres(
  rawIco: string,
  deps: { fetch?: typeof fetch; now?: () => number; cache?: AresCache } = {},
): Promise<AresResult> {
  const ico = normalizeIco(rawIco)
  if (!ico) return { ok: false, error: 'invalid' }

  const now = deps.now?.() ?? Date.now()
  const cache = deps.cache ?? memoryCache
  const cached = cache.get(ico)
  const ttl = cached ? ttlFor(cached.result) : 0
  if (cached && ttl > 0 && now - cached.at < ttl) return cached.result

  const fetchFn = deps.fetch ?? fetch
  let response: Response
  try {
    response = await fetchFn(`${ARES_URL}/${ico}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    return { ok: false, error: 'unavailable' }
  }

  if (response.status === 404) {
    const result: AresResult = { ok: false, error: 'not_found' }
    cache.set(ico, { at: now, result })
    return result
  }
  if (!response.ok) return { ok: false, error: 'unavailable' }

  let data: unknown
  try {
    data = await response.json()
  } catch {
    return { ok: false, error: 'unavailable' }
  }

  const company = parseAresPayload(data, ico)
  if (!company) return { ok: false, error: 'unavailable' }
  const result: AresResult = { ok: true, company }
  cache.set(ico, { at: now, result })
  return result
}
