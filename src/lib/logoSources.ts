// Invoice logos are uploaded by this application into its public logos bucket.
// Accepting arbitrary URLs here would turn PDF rendering into a server-side fetch proxy.
export function isInvoiceLogoUrl(value: unknown, storageUrl = process.env.NEXT_PUBLIC_SUPABASE_URL): value is string {
  if (typeof value !== 'string' || value.length > 2048 || /[\s"'<>\\]/.test(value) || !storageUrl) return false
  try {
    const storage = new URL(storageUrl)
    const logo = new URL(value)
    if (storage.protocol !== 'https:' || logo.origin !== storage.origin || logo.protocol !== 'https:') return false
    if (logo.username || logo.password || logo.search || logo.hash) return false
    // Generated names are <Clerk user ID>/<timestamp>.<extension>. No encoded
    // separators, alternate buckets, signed URLs or path traversal are needed.
    return /^\/storage\/v1\/object\/public\/logos\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.(?:png|jpe?g|webp|svg)$/i.test(logo.pathname)
  } catch {
    return false
  }
}

export function isPdfResourceAllowed(url: string, type: string, redirected = false): boolean {
  if (redirected) return false
  if (type === 'image') {
    return /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(url) || isInvoiceLogoUrl(url)
  }
  // Fonts and payment QR images are embedded by the renderer. Everything else,
  // including documents, scripts, localhost URLs and external redirects, is denied.
  return type === 'font' && /^data:font\/(?:ttf|woff2?);base64,[A-Za-z0-9+/=]+$/i.test(url)
}
