import Link from 'next/link'
import { OPERATOR_NAME } from '@/lib/seo/product'

const C = {
  fg: '#0c0c0e',
  fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#fafafa',
}

// Text a fotku doplní majitel. Nevyplňujeme praxi, tituly ani jméno navíc oproti
// už zveřejněnému provozovateli. Placeholdery zůstanou vidět, dokud je nenahradí.
export function AuthorBox() {
  return (
    <aside
      aria-label="O autorovi"
      style={{
        margin: '40px 0 0',
        padding: '20px 22px',
        borderRadius: 14,
        border: `1px solid ${C.border}`,
        background: C.soft,
        display: 'grid',
        gridTemplateColumns: '88px 1fr',
        gap: 16,
        alignItems: 'start',
      }}
    >
      <div
        aria-label="[fotka]"
        style={{
          width: 88,
          height: 88,
          borderRadius: 12,
          background: '#fff',
          border: `1px dashed ${C.border}`,
          color: C.muted,
          fontSize: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: 8,
        }}
      >
        [fotka]
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase', color: C.muted, marginBottom: 4 }}>
          Autor
        </div>
        <div style={{ fontSize: 18, fontWeight: 600, color: C.fg, marginBottom: 6 }}>
          [jméno autora]
        </div>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: C.fg2, margin: '0 0 10px' }}>
          [krátké představení]
        </p>
        <p style={{ fontSize: 13, lineHeight: 1.55, color: C.muted, margin: 0 }}>
          Na webu je jako autor zatím uveden{' '}
          <Link href="/o-nas" rel="author" style={{ color: C.primary }}>
            {OPERATOR_NAME}
          </Link>
          . Jméno, fotku a představení sem doplníme, až je majitel potvrdí. Jak články vznikají, je na stránce{' '}
          <Link href="/jak-pisu-navody" style={{ color: C.primary }}>
            Jak píšeme návody
          </Link>
          .
        </p>
      </div>
    </aside>
  )
}
