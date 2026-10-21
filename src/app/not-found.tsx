import './globals.css'
import Link from 'next/link'

// 404 mimo jazykové adresy (např. neznámý jazyk v URL). Běžné 404 řeší [locale]/not-found.tsx.
export default function GlobalNotFound() {
  return (
    <html lang="cs">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: '-apple-system, system-ui, sans-serif', color: '#0c0c0e' }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <p style={{ fontSize: 64, fontWeight: 700, letterSpacing: -2, margin: 0 }}>404</p>
          <p style={{ color: '#6b7280', margin: '8px 0 24px' }}>Stránka nenalezena · Page not found</p>
          <Link href="/" style={{ color: '#15803d', fontWeight: 600 }}>fakturo.online</Link>
        </div>
      </body>
    </html>
  )
}
