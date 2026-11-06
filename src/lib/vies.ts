// VIES (EU VAT) check via the official EC SOAP service.
// Transport is always HTTPS; fetch is injectable so tests never hit the real endpoint.

export const VIES_ENDPOINT = 'https://ec.europa.eu/taxation_customs/vies/services/checkVatService'
export const VIES_TIMEOUT_MS = 5_000
export const VIES_MAX_RESPONSE_BYTES = 64_000

/** EU + Northern Ireland VAT country codes used by VIES (EL = Greece). */
export const VIES_COUNTRY_CODES = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'ES', 'FI', 'FR', 'HR', 'HU',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'XI',
])

export type ViesStatus = 'valid' | 'invalid' | 'invalid_input' | 'unavailable'

export type ViesResult = {
  status: ViesStatus
  countryCode?: string
  vatNumber?: string
  name?: string
  address?: string
  fault?: string
}

export type ViesFetch = (input: string, init?: RequestInit) => Promise<Response>

export function parseVatId(raw: string, fallbackCountry?: string): { countryCode: string; vatNumber: string } | null {
  const cleaned = raw.replace(/[\s.\-]/g, '').toUpperCase()
  if (!cleaned) return null

  let countryCode = ''
  let vatNumber = cleaned
  if (/^[A-Z]{2}/.test(cleaned)) {
    countryCode = cleaned.slice(0, 2)
    vatNumber = cleaned.slice(2)
  } else if (fallbackCountry) {
    const fb = fallbackCountry.toUpperCase()
    countryCode = fb === 'GR' ? 'EL' : fb
  }

  if (!VIES_COUNTRY_CODES.has(countryCode)) return null
  if (!/^[0-9A-Z+*.]{2,12}$/.test(vatNumber)) return null
  return { countryCode, vatNumber }
}

function xmlEscape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function buildCheckVatEnvelope(countryCode: string, vatNumber: string): string {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" ' +
    'xmlns:urn="urn:ec.europa.eu:taxud:vies:services:checkVat:types">' +
    '<soapenv:Body><urn:checkVat>' +
    `<urn:countryCode>${xmlEscape(countryCode)}</urn:countryCode>` +
    `<urn:vatNumber>${xmlEscape(vatNumber)}</urn:vatNumber>` +
    '</urn:checkVat></soapenv:Body></soapenv:Envelope>'
  )
}

function textBetween(xml: string, tag: string): string | undefined {
  const re = new RegExp(`<(?:[\\w-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${tag}>`, 'i')
  const m = xml.match(re)
  if (!m) return undefined
  const value = m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()
  return value || undefined
}

function faultString(xml: string): string | undefined {
  return textBetween(xml, 'faultstring') ?? textBetween(xml, 'FaultString')
}

export function parseViesSoapResponse(xml: string): ViesResult {
  if (!xml || xml.length > VIES_MAX_RESPONSE_BYTES) {
    return { status: 'unavailable', fault: 'MALFORMED' }
  }

  const fault = faultString(xml)
  if (fault) {
    const code = fault.trim().toUpperCase()
    if (code === 'INVALID_INPUT') return { status: 'invalid_input', fault: code }
    return { status: 'unavailable', fault: code }
  }

  const validRaw = textBetween(xml, 'valid')
  if (validRaw == null) return { status: 'unavailable', fault: 'MALFORMED' }

  const valid = /^(true|1)$/i.test(validRaw)
  const countryCode = textBetween(xml, 'countryCode')
  const vatNumber = textBetween(xml, 'vatNumber')
  const name = textBetween(xml, 'name')
  const address = textBetween(xml, 'address')

  return {
    status: valid ? 'valid' : 'invalid',
    countryCode,
    vatNumber,
    name: name && name !== '---' ? name : undefined,
    address: address && address !== '---' ? address : undefined,
  }
}

async function readLimited(res: Response, maxBytes: number): Promise<string | null> {
  const reader = res.body?.getReader()
  if (!reader) {
    const text = await res.text()
    return text.length > maxBytes ? null : text
  }
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      try { await reader.cancel() } catch { /* ignore */ }
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks.map(c => Buffer.from(c))).toString('utf8')
}

export async function checkVat(
  countryCode: string,
  vatNumber: string,
  options: { fetch?: ViesFetch; timeoutMs?: number; endpoint?: string } = {},
): Promise<ViesResult> {
  if (!VIES_COUNTRY_CODES.has(countryCode) || !/^[0-9A-Z+*.]{2,12}$/.test(vatNumber)) {
    return { status: 'invalid_input', fault: 'INVALID_INPUT' }
  }

  const fetchFn = options.fetch ?? fetch
  const timeoutMs = options.timeoutMs ?? VIES_TIMEOUT_MS
  const endpoint = options.endpoint ?? VIES_ENDPOINT
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: '""',
      },
      body: buildCheckVatEnvelope(countryCode, vatNumber),
      signal: controller.signal,
      redirect: 'error',
    })

    if (!res.ok) return { status: 'unavailable', fault: `HTTP_${res.status}` }

    const xml = await readLimited(res, VIES_MAX_RESPONSE_BYTES)
    if (xml == null) return { status: 'unavailable', fault: 'MALFORMED' }
    return parseViesSoapResponse(xml)
  } catch (err) {
    if (controller.signal.aborted) {
      return { status: 'unavailable', fault: 'TIMEOUT' }
    }
    const name = err instanceof Error ? err.name : ''
    if (name === 'AbortError' || name === 'TimeoutError') {
      return { status: 'unavailable', fault: 'TIMEOUT' }
    }
    return { status: 'unavailable', fault: 'NETWORK' }
  } finally {
    clearTimeout(timer)
  }
}
