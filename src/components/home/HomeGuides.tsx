import { Link } from '@/i18n/navigation'
import { getPost } from '@/lib/blog'
import { FK } from '@/lib/design/tokens'

// Skutečné články z blogu, v pořadí od vzoru přes náležitosti k postupu vystavení.
export const HOME_GUIDE_SLUGS = ['vzor-faktury', 'nalezitosti-faktury', 'jak-vystavit-fakturu'] as const

const padX = 'clamp(20px, 5vw, 32px)'

export function HomeGuides() {
  const guides = HOME_GUIDE_SLUGS.map(slug => {
    const post = getPost(slug)
    if (!post) throw new Error(`Na homepage chybí článek ${slug}`)
    return post
  })

  return (
    <section aria-labelledby="home-guides-heading" style={{ maxWidth: 1180, margin: '0 auto', padding: `clamp(24px, 5vw, 48px) ${padX} clamp(40px, 7vw, 72px)` }}>
      <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 40px' }}>
        <h2
          id="home-guides-heading"
          style={{ letterSpacing: '-0.04em', fontWeight: 600, fontSize: 'clamp(1.85rem, 4.2vw, 3.25rem)', lineHeight: 1.08, margin: '0 0 12px', color: FK.ink }}
        >
          Návody k fakturaci
        </h2>
        <p style={{ fontSize: 17, color: FK.muted, margin: 0, lineHeight: 1.55 }}>
          Vzor ke stažení, co na fakturu patří a jak ji vystavit.
        </p>
      </div>
      <div style={{ display: 'grid', maxWidth: 720, margin: '0 auto', borderTop: `1px solid ${FK.line}` }}>
        {guides.map(post => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            style={{ display: 'block', padding: '22px 0', borderBottom: `1px solid ${FK.line}`, textDecoration: 'none', color: FK.ink }}
          >
            <span style={{ display: 'block', fontSize: 20, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.3 }}>
              {post.title}
            </span>
            <span style={{ display: 'block', fontSize: 16, lineHeight: 1.55, color: FK.muted, marginTop: 6 }}>
              {post.description}
            </span>
          </Link>
        ))}
      </div>
      <p style={{ textAlign: 'center', margin: '28px 0 0' }}>
        <Link href="/blog" style={{ fontSize: 15, fontWeight: 600, color: FK.accent, textDecoration: 'underline', textUnderlineOffset: 3 }}>
          Všechny návody na blogu
        </Link>
      </p>
    </section>
  )
}
