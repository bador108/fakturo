import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import { JsonLd, breadcrumbs, faqPage, howTo } from '@/components/seo/JsonLd'
import { ArticleSources } from '@/components/blog/ArticleSources'
import type { GuidePage, GuideSection } from '@/lib/seo/prechod-pages'

const C = {
  fg: '#0c0c0e',
  fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#fafafa',
  bg: '#ffffff',
} as const

const h2s: CSSProperties = {
  fontSize: 28,
  fontWeight: 600,
  letterSpacing: -1,
  lineHeight: 1.2,
  color: C.fg,
  margin: '56px 0 16px',
}
const body: CSSProperties = {
  fontSize: 17,
  lineHeight: 1.75,
  color: C.fg2,
  margin: '0 0 16px',
}
const linkStyle: CSSProperties = {
  color: C.primary,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
}

function RichText({ text }: { text: string }) {
  const nodes: ReactNode[] = []
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = re.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    if (match[1] && match[2]) {
      const href = match[2]
      const external = href.startsWith('http')
      nodes.push(
        external ? (
          <a key={key++} href={href} style={linkStyle} rel="noopener noreferrer">
            {match[1]}
          </a>
        ) : (
          <Link key={key++} href={href} style={linkStyle}>
            {match[1]}
          </Link>
        ),
      )
    } else if (match[3]) {
      nodes.push(<strong key={key++}>{match[3]}</strong>)
    }
    last = match.index + match[0].length
  }
  if (last < text.length) nodes.push(text.slice(last))
  return <>{nodes}</>
}

function SectionView({ section }: { section: GuideSection }) {
  return (
    <section>
      {section.screenshot ? (
        <div dangerouslySetInnerHTML={{ __html: `<!-- Místo pro skutečný screenshot: ${section.screenshot.replaceAll('--', ' - ')} -->` }} />
      ) : null}
      <h2 style={h2s}>{section.h2}</h2>
      {section.paragraphs?.map(p => (
        <p key={p.slice(0, 48)} style={body}>
          <RichText text={p} />
        </p>
      ))}
      {section.steps && section.steps.length > 0 ? (
        <ol style={{ ...body, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 18, margin: '8px 0 24px', counterReset: 'krok' }}>
          {section.steps.map((step, i) => (
            <li key={step.title} style={{ display: 'grid', gridTemplateColumns: '2.25rem 1fr', gap: 14, alignItems: 'start' }}>
              <span
                aria-hidden
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: `1px solid ${C.border}`,
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 14,
                  fontWeight: 600,
                  color: C.primary,
                }}
              >
                {i + 1}
              </span>
              <div>
                <div style={{ fontSize: 18, fontWeight: 600, color: C.fg, margin: '4px 0 4px', lineHeight: 1.35 }}>{step.title}</div>
                <p style={{ ...body, fontSize: 16, margin: 0 }}>
                  <RichText text={step.text} />
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {section.table ? (
        <div style={{ overflowX: 'auto', border: `1px solid ${C.border}`, borderRadius: 14, margin: '12px 0 28px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, color: C.fg2 }}>
            <caption style={{ captionSide: 'bottom', textAlign: 'left', padding: '10px 14px', fontSize: 13, color: C.muted, lineHeight: 1.5 }}>
              {section.table.caption}
            </caption>
            <thead style={{ background: C.soft }}>
              <tr>
                {section.table.headers.map(h => (
                  <th
                    key={h || 'col'}
                    scope="col"
                    style={{ textAlign: 'left', padding: '10px 14px', fontWeight: 600, color: C.fg, borderBottom: `1px solid ${C.border}`, verticalAlign: 'bottom' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map(row => (
                <tr key={row[0]}>
                  {row.map((cell, i) => {
                    const style = { padding: '10px 14px', borderBottom: `1px solid ${C.border}`, verticalAlign: 'top', lineHeight: 1.5 } as const
                    return i === 0 ? (
                      <th key={cell} scope="row" style={{ ...style, fontWeight: 600, color: C.fg, textAlign: 'left' }}>
                        {cell}
                      </th>
                    ) : (
                      <td key={`${row[0]}-${i}`} style={style}>
                        {cell}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}

function Cta({ page, compact = false }: { page: GuidePage; compact?: boolean }) {
  return (
    <div
      style={{
        padding: compact ? '28px 24px 30px' : '32px 28px 36px',
        borderRadius: 18,
        border: `1px solid ${C.border}`,
        background: compact ? C.bg : C.soft,
      }}
    >
      <h2 style={{ fontSize: compact ? 22 : 26, fontWeight: 600, letterSpacing: -1, lineHeight: 1.15, margin: '0 0 10px' }}>
        {page.ctaTitle}
      </h2>
      <p style={{ fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '0 0 22px' }}>{page.ctaText}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <Link
          href={page.ctaPrimary?.href ?? '/sign-up'}
          className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
          style={{ background: C.primary, color: '#ffffff', padding: '13px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}
        >
          {page.ctaPrimary?.label ?? 'Založit účet zdarma'}
        </Link>
        <Link
          href={page.ctaSecondary?.href ?? '/cenik'}
          className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
          style={{ background: '#ffffff', color: C.fg2, padding: '12px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: `1px solid ${C.border}` }}
        >
          {page.ctaSecondary?.label ?? 'Prohlédnout ceník'}
        </Link>
      </div>
    </div>
  )
}

export function CsGuidePage({ page }: { page: GuidePage }) {
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={breadcrumbs([{ name: page.h1, path: page.slug }])} />
      <JsonLd data={faqPage(page.faq)} />
      {page.howTo ? <JsonLd data={howTo(page.howTo.name, page.howTo.description, page.howTo.steps)} /> : null}

      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '88px 16px 0' }}>
        <div style={{ maxWidth: 720 }}>
          <h1 style={{ fontWeight: 600, fontSize: 'clamp(2.3rem, 5vw, 3.6rem)', lineHeight: 1.04, letterSpacing: -2.5, margin: '0 0 20px' }}>
            {page.h1}
          </h1>
          <p style={{ fontSize: 19, lineHeight: 1.6, color: C.muted, margin: '0 0 32px' }}>
            <RichText text={page.intro} />
          </p>
        </div>
        <div style={{ maxWidth: 760, marginBottom: 24 }}>
          <Cta page={page} compact />
        </div>
      </section>

      <article style={{ maxWidth: 760, margin: '0 auto', padding: '8px 16px 40px' }}>
        {page.sections.map(section => (
          <SectionView key={section.h2} section={section} />
        ))}

        <section style={{ margin: '56px 0 8px' }}>
          <h2 style={{ ...h2s, margin: '0 0 16px' }}>Časté otázky</h2>
          <div style={{ borderTop: `1px solid ${C.border}` }}>
            {page.faq.map(([q, a]) => (
              <div key={q} style={{ padding: '18px 0', borderBottom: `1px solid ${C.border}` }}>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: C.fg, margin: '0 0 6px', lineHeight: 1.4 }}>{q}</h3>
                <p style={{ ...body, fontSize: 16, margin: 0 }}>{a}</p>
              </div>
            ))}
          </div>
        </section>

        {page.related.length > 0 ? (
          <section style={{ margin: '48px 0 8px' }}>
            <h2 style={{ ...h2s, margin: '0 0 16px' }}>Související stránky</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {page.related.map(item => (
                <Link key={item.href} href={item.href} style={{ ...linkStyle, fontSize: 17, lineHeight: 1.5 }}>
                  {item.label}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <ArticleSources sources={page.sources} />
      </article>

      <section style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 112px' }}>
        <Cta page={page} />
      </section>
    </div>
  )
}
