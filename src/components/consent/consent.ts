// Souhlas s analytickými cookies (Google Analytics). Vercel Web Analytics cookies nepoužívá, souhlas nepotřebuje.
export const CONSENT_COOKIE = 'fakturo_consent'
export const OPEN_COOKIE_SETTINGS = 'fakturo:cookie-settings'
// Po půl roce se zeptáme znovu (doporučení ÚOOÚ).
export const CONSENT_MAX_AGE = 180 * 24 * 60 * 60

export type Consent = 'granted' | 'denied'

export function readConsent(): Consent | null {
  const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=(granted|denied)(?:;|$)`))
  return m ? (m[1] as Consent) : null
}

export function writeConsent(value: Consent) {
  const secure = location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${CONSENT_COOKIE}=${value}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`
}

// Po odvolání souhlasu smaže cookies Google Analytics (_ga, _ga_XXXX) na doméně i nadřazené doméně.
export function clearAnalyticsCookies() {
  const host = location.hostname
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const name of document.cookie.split('; ').map(c => c.split('=')[0])) {
    if (!/^_ga(_|$)/.test(name)) continue
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ''}`
    }
  }
}

// Stránky, které se do analytiky nesmí dostat: veřejný odkaz na fakturu obsahuje přístupový token.
export function isPrivatePath(path: string): boolean {
  try { path = decodeURIComponent(path.split(/[?#]/, 1)[0]).replace(/\/{2,}/g, '/') } catch { return true }
  return /^\/(?:cs\/|en\/|de\/|fr\/|es\/|it\/|pl\/|nl\/|pt\/|sk\/)?(?:f|ucetni|desktop)(?:\/|$)/.test(path)
}
