import type { ArticleSource } from '@/lib/blog/types'

export function ArticleSources({ sources }: { sources: ArticleSource[] }) {
  if (sources.length === 0) return null
  return (
    <section aria-label="Právní předpisy k tématu" style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid #ececef' }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, color: '#0c0c0e', margin: '0 0 16px' }}>Právní předpisy k tématu</h2>
      <ul style={{ paddingLeft: 20, display: 'grid', gap: 14, fontSize: 15, lineHeight: 1.6, color: '#6b7280' }}>
        {sources.map(source => (
          <li key={source.url}>
            <a href={source.url} style={{ color: '#15803d', textDecoration: 'underline', textUnderlineOffset: 3 }}>{source.title}</a>
            <div>{source.detail}</div>
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 13, lineHeight: 1.6, color: '#6b7280', margin: '16px 0 0' }}>
        V předpisu zvol znění účinné pro tvoje plnění. Odkaz na zákon nenahrazuje posouzení konkrétní situace.
      </p>
    </section>
  )
}
