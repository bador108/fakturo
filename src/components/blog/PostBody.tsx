import { Fragment } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { Block } from '@/lib/blog/types'
import { anchorId } from '@/lib/blog'
import { CopyTemplate } from './CopyTemplate'

const C = {
  fg: '#0c0c0e', fg2: '#1f1f23', muted: '#6b7280', border: '#ececef', primary: '#15803d', soft: '#fafafa',
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean)
  return (
    <>
      {parts.map((part, i) => {
        const bold = part.match(/^\*\*([^*]+)\*\*$/)
        if (bold) return <strong key={i} style={{ fontWeight: 600, color: C.fg }}>{bold[1]}</strong>
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
        if (link) {
          return (
            <Link key={i} href={link[2]} style={{ color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>
              {link[1]}
            </Link>
          )
        }
        return <Fragment key={i}>{part}</Fragment>
      })}
    </>
  )
}

const bodyText = { fontSize: 17, lineHeight: 1.75, color: C.fg2 } as const

export const FAQ_ID = 'caste-otazky'

const FORMAT_COLOR = { PDF: '#b91c1c', Word: '#1d4ed8', Excel: '#15803d' } as const

// Obsah článku: nadpisy sekcí jako odkazy na kotvy. Vyhledávače z nich umí udělat odkazy „Přejít na“ ve výsledcích.
export function PostToc({ blocks }: { blocks: Block[] }) {
  const items = blocks.flatMap(b => {
    if (b.t === 'h2') return [{ id: anchorId(b.text), text: b.text }]
    if (b.t === 'faq') return [{ id: FAQ_ID, text: 'Časté otázky' }]
    return []
  })
  if (items.length < 4) return null
  return (
    <nav aria-label="Obsah článku" style={{ margin: '0 0 40px', padding: '20px 24px', borderRadius: 14, background: C.soft, border: `1px solid ${C.border}` }}>
      <div style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, color: C.muted, marginBottom: 10 }}>V článku</div>
      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
        {items.map(item => (
          <li key={item.id}>
            <a href={`#${item.id}`} style={{ fontSize: 15, lineHeight: 1.5, color: C.fg2, textDecoration: 'none' }}>{item.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

// plainLists (landing stránky): seznamy bez zelených teček a bez čísel v kroužcích. Odrážka je
// řádek oddělený linkou, krok má číslo obyčejným písmem. Blog zůstává beze změny.
const plainItem = { ...bodyText, display: 'grid', gridTemplateColumns: '2rem minmax(0,1fr)', gap: 8, padding: '14px 0', borderTop: `1px solid ${C.border}` } as const

export function PostBody({ blocks, faqTitle = 'Časté otázky', plainLists = false }: { blocks: Block[]; faqTitle?: string; plainLists?: boolean }) {
  return (
    <div>
      {blocks.map((block, i) => {
        switch (block.t) {
          case 'h2':
            return (
              <h2 key={i} id={anchorId(block.text)} style={{ fontSize: 28, fontWeight: 600, letterSpacing: -1, lineHeight: 1.2, color: C.fg, margin: '48px 0 16px', scrollMarginTop: 96 }}>
                {block.text}
              </h2>
            )
          case 'p':
            return <p key={i} style={{ ...bodyText, margin: '0 0 20px' }}><Inline text={block.text} /></p>
          case 'ul':
            if (plainLists) return (
              <ul key={i} style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', borderBottom: `1px solid ${C.border}` }}>
                {block.items.map((item, j) => (
                  <li key={j} style={{ ...bodyText, padding: '14px 0', borderTop: `1px solid ${C.border}` }}><Inline text={item} /></li>
                ))}
              </ul>
            )
            return (
              <ul key={i} style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'grid', gap: 10 }}>
                {block.items.map((item, j) => (
                  <li key={j} style={{ ...bodyText, display: 'flex', gap: 14 }}>
                    <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: C.primary, flexShrink: 0, marginTop: 12 }} />
                    <span><Inline text={item} /></span>
                  </li>
                ))}
              </ul>
            )
          case 'ol':
            if (plainLists) return (
              <ol key={i} style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', borderBottom: `1px solid ${C.border}` }}>
                {block.items.map((item, j) => (
                  <li key={j} style={plainItem}>
                    <span aria-hidden style={{ color: C.muted, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{j + 1}.</span>
                    <span><Inline text={item} /></span>
                  </li>
                ))}
              </ol>
            )
            return (
              <ol key={i} style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'grid', gap: 12 }}>
                {block.items.map((item, j) => (
                  <li key={j} style={{ ...bodyText, display: 'flex', gap: 14 }}>
                    <span
                      aria-hidden
                      style={{
                        width: 26, height: 26, borderRadius: 999, background: C.fg, color: '#fff', fontSize: 13,
                        fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2,
                      }}
                    >
                      {j + 1}
                    </span>
                    <span><Inline text={item} /></span>
                  </li>
                ))}
              </ol>
            )
          case 'quote':
            return (
              <blockquote
                key={i}
                style={{ ...bodyText, margin: '0 0 24px', padding: '20px 24px', background: C.soft, borderLeft: `3px solid ${C.primary}`, borderRadius: '0 12px 12px 0' }}
              >
                <Inline text={block.text} />
              </blockquote>
            )
          case 'table':
            return (
              <div key={i} style={{ margin: '0 0 28px' }}>
                <p aria-hidden="true" style={{ fontSize: 14, lineHeight: 1.6, color: C.muted, margin: '0 0 12px' }}>{block.caption}</p>
                <p className="md:hidden" style={{ fontSize: 13, color: C.muted, margin: '0 0 10px' }}>Tabulku můžeš posunout do strany →</p>
                <div role="region" aria-label={block.caption} tabIndex={0} style={{ overflowX: 'auto' }}>
                <table style={{ ...bodyText, width: '100%', minWidth: 640, borderCollapse: 'collapse', fontSize: 15 }}>
                  <caption className="sr-only">{block.caption}</caption>
                  <thead>
                    <tr>{block.headers.map((text, j) => <th key={j} scope="col" style={{ padding: '12px 16px', textAlign: 'left', background: C.soft, borderBottom: `1px solid ${C.border}` }}>{text}</th>)}</tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, j) => (
                      <tr key={j}>{row.map((text, k) => k === 0
                        ? <th key={k} scope="row" style={{ padding: '12px 16px', textAlign: 'left', verticalAlign: 'top', borderBottom: `1px solid ${C.border}` }}><Inline text={text} /></th>
                        : <td key={k} style={{ padding: '12px 16px', verticalAlign: 'top', borderBottom: `1px solid ${C.border}` }}><Inline text={text} /></td>)}</tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )
          case 'tip':
            return (
              <aside
                key={i}
                style={{ margin: '40px 0 8px', padding: '22px 24px', borderRadius: 14, background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.22)' }}
              >
                <div style={{ fontSize: 16, fontWeight: 600, color: C.fg, marginBottom: 6 }}>{block.title}</div>
                <p style={{ ...bodyText, fontSize: 16, margin: 0 }}><Inline text={block.text} /></p>
              </aside>
            )
          case 'figure':
            return (
              <figure key={i} style={{ margin: '8px 0 32px' }}>
                <div style={{ border: `1px solid ${C.border}`, borderRadius: 14, overflow: 'hidden', background: '#fff' }}>
                  <Image src={block.src} width={block.width} height={block.height} alt={block.alt} sizes="(max-width: 760px) 100vw, 712px" style={{ width: '100%', height: 'auto', display: 'block' }} />
                </div>
                {(block.caption || block.pdf) && (
                  <figcaption style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginTop: 12, fontSize: 14, lineHeight: 1.6, color: C.muted }}>
                    {block.caption && <span>{block.caption}</span>}
                    {block.pdf && (
                      <a href={block.pdf} download style={{ color: C.primary, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                        Stáhnout vzor v PDF
                      </a>
                    )}
                  </figcaption>
                )}
              </figure>
            )
          case 'template':
            return <CopyTemplate key={i} title={block.title} text={block.text} />
          case 'downloads':
            return (
              <aside key={i} style={{ margin: '8px 0 32px', padding: '20px 22px', borderRadius: 14, border: `1px solid ${C.border}`, background: C.soft }}>
                <div style={{ fontSize: 16, fontWeight: 600, color: C.fg, marginBottom: 12 }}>{block.title}</div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {block.items.map(item => (
                    <a
                      key={item.href}
                      href={item.href}
                      download
                      style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 10, background: '#fff', border: `1px solid ${C.border}`, color: C.fg2, textDecoration: 'none', fontSize: 15 }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: '#fff', background: FORMAT_COLOR[item.format], borderRadius: 6, padding: '3px 0', width: 52, flexShrink: 0, textAlign: 'center' }}>
                        {item.format.toUpperCase()}
                      </span>
                      <span style={{ flex: 1 }}>{item.label}</span>
                      <span aria-hidden style={{ color: C.primary, fontWeight: 600 }}>Stáhnout</span>
                    </a>
                  ))}
                </div>
              </aside>
            )
          case 'faq':
            return (
              <section key={i} style={{ margin: '48px 0 8px' }}>
                <h2 id={FAQ_ID} style={{ fontSize: 28, fontWeight: 600, letterSpacing: -1, lineHeight: 1.2, color: C.fg, margin: '0 0 16px', scrollMarginTop: 96 }}>{faqTitle}</h2>
                <div style={{ borderTop: `1px solid ${C.border}` }}>
                  {block.items.map((item, j) => (
                    <div key={j} style={{ padding: '18px 0', borderBottom: `1px solid ${C.border}` }}>
                      <h3 style={{ fontSize: 18, fontWeight: 600, color: C.fg, margin: '0 0 6px', lineHeight: 1.4 }}>{item.q}</h3>
                      <p style={{ ...bodyText, fontSize: 16, margin: 0 }}><Inline text={item.a} /></p>
                    </div>
                  ))}
                </div>
              </section>
            )
        }
      })}
    </div>
  )
}
