export const SITE = 'https://fakturo.online'
export const ENDPOINT = 'https://search.seznam.cz/indexnow'
export const PREFLIGHT_USER_AGENT = 'Fakturo-IndexNow-Preflight/1.0'
const MAX_BYTES = 2_000_000
const MAX_URLS = 10_000
const PRIVATE_ROUTES = new Set(['api', 'dashboard', 'sign-in', 'sign-up', 'checkout', 'desktop', 'settings', 'invoices', 'clients', 'expenses', 'finance', 'recurring', 'import', 'dane', 'zpravy', 'f', 'ucetni'])

export function publicUrl(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\s?#\\]/.test(value)) throw new Error('URL musí být úplná kanonická adresa bez parametrů či fragmentu.')
  let parsed
  try { parsed = new URL(value) } catch { throw new Error('Neplatná URL.') }
  if (parsed.origin !== SITE || parsed.username || parsed.password || parsed.port || parsed.href !== value) throw new Error('Povoleny jsou pouze přesné HTTPS adresy fakturo.online.')
  const segments = parsed.pathname.split('/').filter(Boolean)
  const route = /^[a-z]{2}$/.test(segments[0] ?? '') ? segments[1] : segments[0]
  if (PRIVATE_ROUTES.has(route)) throw new Error('Soukromé, přihlašovací a API adresy se neodesílají.')
  return parsed.href
}

export function selectedUrls(values, sitemap) {
  if (!Array.isArray(values) || !values.length || values.length > MAX_URLS) throw new Error('Vyber 1 až 10 000 konkrétních změněných URL.')
  const urls = [...new Set(values.map(publicUrl))]
  if (urls.some(url => !sitemap.has(url))) throw new Error('Každá vybraná URL musí být uvedená v aktuální veřejné sitemapě.')
  return urls
}

function decodeXml(value) {
  return value.replace(/&(?:amp|quot|apos|lt|gt);/g, entity => ({ '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' })[entity])
}

export function sitemapUrls(xml) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || !/<urlset\b/.test(xml) || !/<\/urlset>\s*$/.test(xml)) throw new Error('Sitemap není podporovaný XML urlset.')
  const urls = [...xml.matchAll(/<url(?:\s[^>]*)?>([\s\S]*?)<\/url>/g)].map(([, entry]) => {
    const locations = [...entry.matchAll(/<loc>([^<]+)<\/loc>/g)]
    if (locations.length !== 1) throw new Error('Neplatná položka sitemapy.')
    return publicUrl(decodeXml(locations[0][1].trim()))
  })
  if (!urls.length || urls.length > MAX_URLS || new Set(urls).size !== urls.length) throw new Error('Sitemap je prázdná, příliš velká nebo obsahuje duplicity.')
  return new Set(urls)
}

async function responseText(response, limit = MAX_BYTES) {
  if (Number(response.headers.get('content-length')) > limit) throw new Error('Odpověď je příliš velká.')
  if (!response.body) throw new Error('Prázdná odpověď serveru.')
  const reader = response.body.getReader()
  const chunks = []
  let bytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > limit) throw new Error('Odpověď je příliš velká.')
      chunks.push(value)
    }
    return Buffer.concat(chunks).toString('utf8')
  } finally { await reader.cancel().catch(() => {}) }
}

async function get(fetcher, url, limit) {
  const response = await fetcher(url, { redirect: 'manual', signal: AbortSignal.timeout(15_000), headers: { Accept: 'text/html, application/xml, text/plain', 'User-Agent': PREFLIGHT_USER_AGENT } })
  if (response.status !== 200 || response.redirected || response.url && response.url !== url) throw new Error(`Kontrola HTTP selhala (${response.status}).`)
  return { response, text: await responseText(response, limit) }
}

function attributes(tag) {
  const values = {}
  for (const [, name, quoted, single, unquoted] of tag.matchAll(/([a-z][\w:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
    if (Object.hasOwn(values, name.toLowerCase())) throw new Error('Nejednoznačný HTML atribut.')
    values[name.toLowerCase()] = decodeXml(quoted ?? single ?? unquoted)
  }
  return values
}

export function verifyPage(url, html, headers) {
  if (!/text\/html/i.test(headers.get('content-type') ?? '') || /\b(?:noindex|none)\b/i.test(headers.get('x-robots-tag') ?? '')) throw new Error('Stránka nemá indexovatelnou HTML odpověď.')
  const head = html.match(/<head(?:\s[^>]*)?>([\s\S]*?)<\/head>/i)?.[1]
  if (!head) throw new Error('HTML stránka nemá hlavičku.')
  const tags = head.match(/<(?:meta|link)\b[^>]*>/gi) ?? []
  const canonicals = []
  for (const tag of tags) {
    const attr = attributes(tag)
    if (/^<meta\b/i.test(tag) && /^(?:robots|seznambot|googlebot)$/i.test(attr.name ?? '') && /\b(?:noindex|none)\b/i.test(attr.content ?? '')) throw new Error('Stránka zakazuje indexaci.')
    if (/^<link\b/i.test(tag) && (attr.rel ?? '').toLowerCase().split(/\s+/).includes('canonical')) canonicals.push(attr.href)
  }
  let canonical
  try { canonical = canonicals.length === 1 ? new URL(canonicals[0]).href : undefined } catch { /* Invalid canonical fails below. */ }
  if (canonical !== url) throw new Error('Stránka nemá právě jednu shodnou kanonickou URL.')
}

export async function notifySeznam({ urls, key, submit = false, fetcher = fetch }) {
  if (typeof submit !== 'boolean' || !/^[a-f0-9]{32}$/.test(key)) throw new Error('Neplatný režim nebo IndexNow klíč.')
  // Validate before any network request so a private/foreign input cannot be fetched.
  if (!Array.isArray(urls) || !urls.length || urls.length > MAX_URLS) throw new Error('Vyber 1 až 10 000 konkrétních změněných URL.')
  urls.forEach(publicUrl)
  const sitemap = sitemapUrls((await get(fetcher, `${SITE}/sitemap.xml`)).text)
  const selected = selectedUrls(urls, sitemap)
  if (!submit) return { mode: 'dry-run', urls: selected, message: 'Náhled: Seznam nebyl kontaktován. Před odesláním budou ověřeny stránky i zveřejněný klíč.' }
  const keyLocation = `${SITE}/${key}.txt`
  if ((await get(fetcher, keyLocation, 128)).text !== key) throw new Error('Zveřejněný IndexNow klíč není shodný s místním souborem.')
  // Complete all checks before the single notification. No retries or partial batches.
  for (const url of selected) {
    const { response, text } = await get(fetcher, url)
    verifyPage(url, text, response.headers)
  }
  const response = await fetcher(ENDPOINT, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(15_000),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation, urlList: selected }),
  })
  if (response.redirected || response.status !== 200 && response.status !== 202) throw new Error(`Seznam oznámení nepotvrdil (HTTP ${response.status}). Požadavek nebyl automaticky opakován.`)
  return { mode: 'submit', urls: selected, status: response.status, message: response.status === 202 ? 'Seznam přijal oznámení; ověření klíče čeká na dokončení. Nejde o potvrzení indexace.' : 'Seznam přijal oznámení změny. Nejde o potvrzení indexace.' }
}
