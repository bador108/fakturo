'use client'

import { isPrivatePath, readConsent } from '@/components/consent/consent'
import { LANDING_SLUGS } from '@/lib/seo/landing-routes'

// Injected by next.config.mjs from published filenames; no article bodies enter
// the client bundle. Without the manifest, retain anonymous article grouping.
declare const __FAKTURO_BLOG_SLUGS__: readonly string[]
const blogSlugs = new Set(typeof __FAKTURO_BLOG_SLUGS__ === 'undefined' ? [] : __FAKTURO_BLOG_SLUGS__)

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || 'G-9EVBD9KGW0'
const ORIGIN = 'https://fakturo.online'
const ACQUISITION_KEY = 'fakturo:analytics:acquisition:v1'
const SOURCE_MEDIA = {
  google: ['organic', 'cpc'], bing: ['organic', 'cpc'], seznam: ['organic', 'cpc'],
  duckduckgo: ['organic'], yahoo: ['organic'],
  facebook: ['social', 'paid_social'], instagram: ['social', 'paid_social'],
  linkedin: ['social', 'paid_social'], youtube: ['social', 'paid_social'],
  tiktok: ['social', 'paid_social'], x: ['social', 'paid_social'],
  chatgpt: ['ai'], perplexity: ['ai'], claude: ['ai'], gemini: ['ai'], copilot: ['ai'],
  newsletter: ['email'], email: ['email'], partner: ['referral'], referral: ['referral'], direct: ['(none)'],
} as const
type AcquisitionSource = keyof typeof SOURCE_MEDIA
type Acquisition = { source: AcquisitionSource; medium: typeof SOURCE_MEDIA[AcquisitionSource][number] }
const LOCALES = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'] as const
const EVENTS = [
  'generator_started', 'generator_pdf_downloaded', 'generator_save_prompt_shown', 'generator_transfer_started',
  'sign_up_completed', 'invoice_saved', 'first_invoice_saved',
  'onboarding_step_clicked', 'onboarding_completed',
  'marketing_cta_clicked', 'checkout_requested',
] as const
const VALUES = {
  locale: LOCALES,
  source: ['generator', 'invoice_form', 'faktik', 'onboarding', 'marketing', 'billing'],
  method: ['email', 'google'],
  invoice_type: ['faktura', 'zalohova', 'nabidka', 'opravny', 'ddpp'],
  status: ['draft', 'sent'],
  action: ['create', 'update'],
  step: ['supplier', 'client', 'invoice', 'assistant'],
  target: ['generator', 'sign_up', 'dashboard', 'checkout'],
  placement: ['hero', 'navigation', 'pricing', 'footer', 'landing', 'upgrade', 'save_prompt'],
  plan: ['free', 'start', 'pro'],
  billing: ['monthly', 'annual'],
} as const

export type ProductEventName = typeof EVENTS[number]
export type ProductEventProps = { [Key in keyof typeof VALUES]?: typeof VALUES[Key][number] }
type AnalyticsWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
  fakturoAnalyticsReady?: boolean
}

function knownSource(value: string | null): AcquisitionSource | null {
  return value && Object.hasOwn(SOURCE_MEDIA, value) ? value as AcquisitionSource : null
}

// Only fixed acquisition labels leave the browser; never raw campaign values,
// referral paths, query strings or arbitrary hostnames.
export function classifyAcquisition(pageHref: string, referrer: string): Acquisition {
  try {
    const page = new URL(pageHref, ORIGIN)
    const source = knownSource(page.searchParams.get('utm_source')?.toLowerCase() ?? null)
    if (source && source !== 'direct' && source !== 'referral') {
      const requested = page.searchParams.get('utm_medium')?.toLowerCase()
      const media = SOURCE_MEDIA[source] as readonly string[]
      return { source, medium: media.includes(requested ?? '') ? requested as Acquisition['medium'] : SOURCE_MEDIA[source][0] }
    }
    if (!referrer) return { source: 'direct', medium: '(none)' }
    const host = new URL(referrer).hostname.toLowerCase()
    if (host === page.hostname || host === 'fakturo.online' || host.endsWith('.fakturo.online') ||
      /^(?:accounts|login|auth)\./.test(host) || /(?:^|\.)clerk\.(?:com|accounts\.dev)$/.test(host) || host === 'appleid.apple.com') {
      return { source: 'direct', medium: '(none)' }
    }
    const matchDomain = (domain: string) => host === domain || host.endsWith(`.${domain}`)
    const aiDomains: [string, AcquisitionSource][] = [
      ['chatgpt.com', 'chatgpt'], ['chat.openai.com', 'chatgpt'],
      ['perplexity.ai', 'perplexity'], ['claude.ai', 'claude'],
      ['gemini.google.com', 'gemini'], ['copilot.microsoft.com', 'copilot'],
    ]
    const aiSource = aiDomains.find(([domain]) => matchDomain(domain))?.[1]
    if (aiSource) return { source: aiSource, medium: 'ai' }
    if (/^(?:[a-z0-9-]+\.)?google\.(?:com|cz|sk|de|fr|es|it|pl|nl|pt|co\.uk)$/.test(host)) return { source: 'google', medium: 'organic' }
    const domains: [string, AcquisitionSource][] = [
      ['bing.com', 'bing'], ['seznam.cz', 'seznam'], ['duckduckgo.com', 'duckduckgo'], ['yahoo.com', 'yahoo'],
      ['facebook.com', 'facebook'], ['instagram.com', 'instagram'], ['linkedin.com', 'linkedin'], ['youtube.com', 'youtube'],
      ['tiktok.com', 'tiktok'], ['x.com', 'x'], ['t.co', 'x'],
    ]
    const found = domains.find(([domain]) => matchDomain(domain))?.[1]
    return found ? { source: found, medium: SOURCE_MEDIA[found][0] } : { source: 'referral', medium: 'referral' }
  } catch { return { source: 'direct', medium: '(none)' } }
}

function acquisition(browser: AnalyticsWindow): Acquisition {
  try {
    const saved: unknown = JSON.parse(browser.sessionStorage.getItem(ACQUISITION_KEY) ?? 'null')
    if (saved && typeof saved === 'object' && 'source' in saved && 'medium' in saved && typeof saved.source === 'string' && typeof saved.medium === 'string') {
      const source = knownSource(saved.source)
      if (source && (SOURCE_MEDIA[source] as readonly string[]).includes(saved.medium)) return { source, medium: saved.medium as Acquisition['medium'] }
    }
  } catch { /* Storage is optional; never affects product actions. */ }
  const result = classifyAcquisition(browser.location.href, document.referrer)
  try { browser.sessionStorage.setItem(ACQUISITION_KEY, JSON.stringify(result)) } catch { /* Consent exists; storage may still be blocked. */ }
  return result
}

// Routes are allowlisted, never copied from a customer name, invoice ID or query.
// Shared document/accountant links are excluded entirely, including locale prefixes.
export function analyticsPath(input: string): string | null {
  let path: string
  try { path = new URL(input, ORIGIN).pathname } catch { return null }
  if (isPrivatePath(path)) return null
  const parts = path.split('/').filter(Boolean)
  const locale = LOCALES.includes(parts[0] as typeof LOCALES[number]) ? parts.shift() : null
  const prefix = locale ? `/${locale}` : ''
  const first = parts[0]
  if (!first) return prefix || '/'
  if (first === 'clients') return `${prefix}/clients${parts.length > 1 ? '/[client]' : ''}`
  if (first === 'invoices') return `${prefix}/invoices${parts.length > 1 ? parts[1] === 'new' ? '/new' : '/[invoice]' : ''}`
  if (first === 'blog') {
    if (parts.length === 1) return `${prefix}/blog`
    const published = (!locale || locale === 'cs') && parts.length === 2 && blogSlugs.has(parts[1])
    return `${prefix}/blog/${published ? parts[1] : '[article]'}`
  }
  if (first === 'settings') return `${prefix}/settings${parts[1] === 'ai' ? '/ai' : ''}`
  if (first === 'sign-up' || first === 'sign-in') return `${prefix}/${first}`
  const staticRoutes: readonly string[] = ['generator', 'dashboard', 'expenses', 'recurring', 'finance', 'import', 'zpravy', 'dane', 'checkout', 'kontakt', 'pravidelne-fakturace', 'obchodni-podminky', 'funkce', 'gdpr', 'cenik', 'o-nas', 'kalkulacka-dph', 'jak-pisu-navody', 'generator-qr-platby', 'vyhledavani-ico', 'sablony-faktur', 'alternativa-k-fakturoidu', 'prechod-z-idokladu', 'prechod-z-money-s3', 'export-faktur-do-pohody', 'qr-platba-na-fakture', ...LANDING_SLUGS]
  return staticRoutes.includes(first) && parts.length === 1 ? `${prefix}/${first}` : `${prefix}/[page]`
}

function context() {
  if (typeof window === 'undefined' || !/^G-[A-Z0-9]+$/.test(GA_ID)) return null
  try {
    if (readConsent() !== 'granted') return null
    const path = analyticsPath(window.location.pathname)
    if (!path) return null
    return { browser: window as AnalyticsWindow, page: { page_location: `${ORIGIN}${path}`, page_referrer: '', page_title: 'Fakturo' } }
  } catch { return null }
}

// Safe events may queue only AFTER consent. No business payload or pre-consent
// activity is retained, even while the remote Google script is still loading.
export function initializeProductAnalytics(): boolean {
  const current = context()
  if (!current) return false
  try {
    const { browser, page } = current
    if (browser.fakturoAnalyticsReady) return true
    browser.dataLayer ??= []
    // Google tag distinguishes its Arguments command objects from data-layer arrays.
    // eslint-disable-next-line prefer-rest-params
    browser.gtag ??= function () { browser.dataLayer!.push(arguments) }
    browser.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
    browser.gtag('js', new Date())
    const origin = acquisition(browser)
    browser.gtag('config', GA_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, ignore_referrer: true, campaign_source: origin.source, campaign_medium: origin.medium, ...page })
    browser.fakturoAnalyticsReady = true
    return true
  } catch { return false }
}

function safeProps(input: ProductEventProps): Record<string, string> {
  const result: Record<string, string> = {}
  for (const key of Object.keys(VALUES) as (keyof typeof VALUES)[]) {
    const value = input[key]
    if (typeof value === 'string' && (VALUES[key] as readonly string[]).includes(value)) result[key] = value
  }
  return result
}

export function trackProductEvent(name: ProductEventName, props: ProductEventProps = {}): boolean {
  if (!(EVENTS as readonly string[]).includes(name)) return false
  try {
    if (!initializeProductAnalytics()) return false
    const current = context()
    if (!current) return false
    current.browser.gtag?.('event', name, { ...safeProps(props), ...current.page, send_to: GA_ID })
    return true
  } catch { return false }
}

export function trackMarketingCta(
  target: NonNullable<ProductEventProps['target']>,
  placement: NonNullable<ProductEventProps['placement']>,
  props: Pick<ProductEventProps, 'locale' | 'plan' | 'billing'> = {},
): boolean {
  if (!(VALUES.target as readonly string[]).includes(target) || !(VALUES.placement as readonly string[]).includes(placement)) return false
  return trackProductEvent('marketing_cta_clicked', { ...props, source: 'marketing', target, placement })
}

// A plan was selected and the billing flow requested. This is deliberately not
// a purchase event: /checkout can still require sign-up, fail, or open the portal.
export function trackCheckoutStarted(props: Pick<ProductEventProps, 'locale' | 'plan' | 'billing'>): boolean {
  if (!props.plan || !['start', 'pro'].includes(props.plan) || !props.billing || !(VALUES.billing as readonly string[]).includes(props.billing)) return false
  return trackProductEvent('checkout_requested', { locale: props.locale, plan: props.plan, billing: props.billing, source: 'billing' })
}

export function trackAnalyticsPageView(): boolean {
  try {
    if (!initializeProductAnalytics()) return false
    const current = context()
    if (!current) return false
    current.browser.gtag?.('event', 'page_view', { ...current.page, send_to: GA_ID })
    return true
  } catch { return false }
}

const completedSignUps = new Set<string>()
const pendingSignUps = new Map<string, Promise<boolean>>()

// Call only with Clerk's completed sign-up result, after session activation.
// The account ID stays local: only a SHA-256 dedupe marker is stored per tab.
export function trackSignUpCompleted(userId: string, props: ProductEventProps = {}): Promise<boolean> {
  if (!context() || !userId || userId.length > 200) return Promise.resolve(false)
  const existing = pendingSignUps.get(userId)
  if (existing) return existing
  const pending = (async () => {
    try {
      const bytes = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId))
      if (!context()) return false
      const digest = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
      const key = `fakturo:analytics:signup:${digest}`
      if (completedSignUps.has(digest)) return false
      try { if (window.sessionStorage.getItem(key) === '1') return false } catch { /* RAM dedupe still works. */ }
      if (!trackProductEvent('sign_up_completed', props)) return false
      completedSignUps.add(digest)
      try { window.sessionStorage.setItem(key, '1') } catch { /* Analytics must not block registration. */ }
      return true
    } catch { return false }
  })()
  pendingSignUps.set(userId, pending)
  void pending.finally(() => pendingSignUps.delete(userId))
  return pending
}
