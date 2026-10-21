const LOCALES = new Set(['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'])
const APP_PATHS = new Set(['dashboard', 'invoices', 'clients', 'expenses', 'dane', 'finance', 'recurring', 'settings', 'zpravy', 'import'])

function barePath(pathname) {
  const parts = pathname.split('/').filter(Boolean)
  if (LOCALES.has(parts[0])) parts.shift()
  return '/' + parts.join('/')
}

function isAppUrl(value, origin) {
  try {
    const url = new URL(value)
    if (url.origin !== origin || url.username || url.password) return false
    const path = barePath(url.pathname)
    return APP_PATHS.has(path.split('/')[1]) || ['/desktop/start', '/desktop/callback'].includes(path)
  } catch { return false }
}

function isSignInUrl(value, origin) {
  try {
    const url = new URL(value)
    return url.origin === origin && /^\/sign-(in|up)(\/|$)/.test(barePath(url.pathname))
  } catch { return false }
}

function isDownloadUrl(value, origin) {
  try {
    const url = new URL(value)
    return url.origin === origin && !url.username && !url.password && /^\/api\/(pdf|export|expenses\/[^/]+\/receipt)(\/|$)/.test(url.pathname)
  } catch { return false }
}

function externalUrl(value) {
  try {
    const url = new URL(value)
    if (url.username || url.password || value.length > 8000) return null
    // No arbitrary OS protocols or local HTTP services via shell.openExternal.
    if (url.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return url.href
    if (url.protocol === 'mailto:' && !/[\r\n]/.test(decodeURIComponent(value))) return url.href
  } catch { /* malformed URL */ }
  return null
}

module.exports = { barePath, isAppUrl, isSignInUrl, isDownloadUrl, externalUrl }
