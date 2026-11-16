import Link from 'next/link'
import type { ArticleSource } from '@/lib/blog/types'
import { formatBlogDate } from '@/lib/blog'

export function ArticleSources({ sources }: { sources: ArticleSource[] }) {
  if (sources.length === 0) return null
  return (
    <section aria-label="Zdroje a předpisy k tématu" style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid #ececef' }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, color: '#0c0c0e', margin: '0 0 16px' }}>Zdroje a předpisy k tématu</h2>
      <ul style={{ paddingLeft: 20, display: 'grid', gap: 14, fontSize: 15, lineHeight: 1.6, color: '#6b7280' }}>
        {sources.map(source => (
          <li key={source.url}>
            <a href={source.url} style={{ color: '#15803d', textDecoration: 'underline', textUnderlineOffset: 3 }}>{source.title}</a>
            <div>{source.detail}</div>
            {source.checked && <div style={{ fontSize: 13 }}>Porovnáno se zdrojem <time dateTime={source.checked}>{formatBlogDate(source.checked)}</time>.</div>}
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 13, lineHeight: 1.6, color: '#6b7280', margin: '16px 0 0' }}>
        Datum u zdroje je datum porovnání uvedených údajů, ne posudek. Podrobnosti jsou na stránce <Link href="/jak-pisu-navody" style={{ color: '#15803d', textDecoration: 'underline', textUnderlineOffset: 3 }}>Jak píšeme návody</Link>.
      </p>
    </section>
  )
}
