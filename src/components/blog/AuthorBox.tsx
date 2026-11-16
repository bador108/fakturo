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

export type AuthorProfile = {
  name: string
  bio: string
  photoSrc: string
}

// Vyplní majitel. Prázdné hodnoty znamenají, že se rámeček na webu vůbec nezobrazí.
export const AUTHOR_PROFILE: AuthorProfile = {
  name: '',
  bio: '',
  photoSrc: '',
}

const PLACEHOLDER = /^\[[^\]]+\]$/

function filled(value: string): boolean {
  const text = value.trim()
  return Boolean(text) && !PLACEHOLDER.test(text)
}

export function isAuthorPublished(profile: AuthorProfile = AUTHOR_PROFILE): boolean {
  return filled(profile.name) && filled(profile.bio) && filled(profile.photoSrc)
}

export function AuthorBox({ profile = AUTHOR_PROFILE }: { profile?: AuthorProfile }) {
  if (!isAuthorPublished(profile)) return null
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={profile.photoSrc}
        alt=""
        width={88}
        height={88}
        style={{ width: 88, height: 88, borderRadius: 12, objectFit: 'cover', background: '#fff' }}
      />
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: 0.4, textTransform: 'uppercase', color: C.muted, marginBottom: 4 }}>
          Autor
        </div>
        <div style={{ fontSize: 18, fontWeight: 600, color: C.fg, marginBottom: 6 }}>
          {profile.name}
        </div>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: C.fg2, margin: '0 0 10px' }}>
          {profile.bio}
        </p>
        <p style={{ fontSize: 13, lineHeight: 1.55, color: C.muted, margin: 0 }}>
          Provozovatel webu je{' '}
          <Link href="/o-nas" rel="author" style={{ color: C.primary }}>
            {OPERATOR_NAME}
          </Link>
          . Jak články vznikají, je na stránce{' '}
          <Link href="/jak-pisu-navody" style={{ color: C.primary }}>
            Jak píšeme návody
          </Link>
          .
        </p>
      </div>
    </aside>
  )
}
