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

export const LOGO_MAX_BYTES = 2 * 1024 * 1024
export type LogoImageType = 'image/png' | 'image/jpeg' | 'image/webp'
export const LOGO_EXTENSIONS: Record<LogoImageType, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

/**
 * The real image format from the file's first bytes, never from the browser-supplied MIME type.
 * SVG is deliberately unsupported for new uploads: it can carry scripts and is served publicly.
 */
export function detectLogoImageType(bytes: Uint8Array): LogoImageType | null {
  const starts = (signature: number[], offset = 0) => bytes.length >= offset + signature.length && signature.every((value, index) => bytes[offset + index] === value)
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (starts([0xff, 0xd8, 0xff])) return 'image/jpeg'
  // RIFF....WEBP
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp'
  return null
}
