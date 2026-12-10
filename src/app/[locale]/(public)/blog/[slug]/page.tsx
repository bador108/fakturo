import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { ArticleSources } from '@/components/blog/ArticleSources'
import { AuthorBox } from '@/components/blog/AuthorBox'
import { PostBody, PostToc } from '@/components/blog/PostBody'
import { JsonLd, breadcrumbs, faqPage } from '@/components/seo/JsonLd'
import { OG_IMAGE } from '@/i18n/seo'
import { posts, getPost, readingMinutes, formatBlogDate, lastModified, wordCount, anchorId } from '@/lib/blog'
import { OPERATOR_NAME, organizationJsonLd, personJsonLd } from '@/lib/seo/product'

const BASE = 'https://fakturo.online'

export const dynamicParams = false

// Články jsou jen česky — jiné jazyky na /…/blog/… vrátí 404.
export function generateStaticParams() {
  return posts.map(p => ({ locale: 'cs', slug: p.slug }))
}

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const post = getPost(params.slug)
  if (!post) return {}
  const url = `${BASE}/blog/${post.slug}`
  return {
    title: post.seoTitle ?? `${post.title} – Fakturo`,
    description: post.description,
    alternates: { canonical: url },
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: 'article',
      locale: 'cs_CZ',
      siteName: 'Fakturo',
      images: [OG_IMAGE],
      authors: [`${BASE}/o-nas`],
      publishedTime: post.published,
      modifiedTime: lastModified(post),
      section: post.category,
    },
  }
}

const C = {
  bg: '#ffffff', fg: '#0c0c0e', fg2: '#1f1f23', muted: '#6b7280', border: '#ececef', primary: '#15803d',
}

export default async function BlogPostPage({ params: paramsPromise }: { params: Promise<{ slug: string; locale: string }> }) {
  const params = await paramsPromise
  const post = getPost(params.slug)
  if (!post || params.locale !== 'cs') notFound()
  setRequestLocale('cs')

  const url = `${BASE}/blog/${post.slug}`
  const related = post.related.map(getPost).filter((p): p is NonNullable<typeof p> => Boolean(p))
  const faq = post.blocks.flatMap(b => (b.t === 'faq' ? b.items : []))
  // Obrázek článku: první ukázka dokladu, jinak sdílený obrázek webu (Google ho u článků chce)
  const figure = post.blocks.find(b => b.t === 'figure')
  const image = figure && figure.t === 'figure' ? `${BASE}${figure.src}` : `${BASE}/opengraph-image.png`

  const howTo = post.howTo ? post.blocks.find(b => b.t === 'ol') : undefined
  // Nejnovější datum porovnání se zdrojem; zobrazí se jen tam, kde je u zdroje doložené.
  const sourcesChecked = post.sources?.flatMap(source => (source.checked ? [source.checked] : [])).sort().at(-1)
  const plainText = (text: string) => text.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    image,
    datePublished: post.published,
    dateModified: lastModified(post),
    inLanguage: 'cs',
    articleSection: post.category,
    wordCount: wordCount(post),
    citation: post.sources?.map(source => ({ '@type': 'CreativeWork', name: source.title, url: source.url })),
    mainEntityOfPage: url,
    author: personJsonLd(),
    ...(post.reviewedBy ? { reviewedBy: { '@type': 'Person', name: post.reviewedBy.name, jobTitle: post.reviewedBy.role, ...(post.reviewedBy.url ? { url: post.reviewedBy.url } : {}) } } : {}),
    publisher: organizationJsonLd(),
  }

  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={articleJsonLd} />
      {howTo?.t === 'ol' && <JsonLd data={{ '@context': 'https://schema.org', '@type': 'HowTo',
        name: post.title, description: post.description, url, inLanguage: 'cs',
        step: howTo.items.map((text, index) => ({ '@type': 'HowToStep', position: index + 1, text: plainText(text) })),
      }} />}

      <JsonLd data={breadcrumbs([{ name: 'Blog', path: '/blog' }, { name: post.title, path: `/blog/${post.slug}` }])} />
      {faq.length > 0 && <JsonLd data={faqPage(faq.map(i => [i.q.replace(/\*\*/g, ''), i.a.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')]))} />}

      <article style={{ maxWidth: 760, margin: '0 auto', padding: '72px 24px 40px' }}>
        <nav aria-label="Drobečková navigace" style={{ fontSize: 14, color: C.muted, marginBottom: 28 }}>
          <Link href="/blog" style={{ color: C.muted, textDecoration: 'none' }}>Blog</Link>
          <span aria-hidden style={{ margin: '0 8px' }}>/</span>
          <Link href={`/blog#${anchorId(post.category)}`} style={{ color: C.muted, textDecoration: 'none' }}>{post.category}</Link>
        </nav>

        <h1 style={{ fontWeight: 600, fontSize: 'clamp(2.1rem, 4.6vw, 3.4rem)', lineHeight: 1.05, letterSpacing: -2, margin: '0 0 20px' }}>
          {post.title}
        </h1>
        {post.answer && (
          <p className="aeo-answer" style={{ fontSize: 19, lineHeight: 1.65, color: C.fg2, margin: '0 0 20px' }}>{post.answer}</p>
        )}
        <div style={{ fontSize: 14, color: C.muted, paddingBottom: 32, marginBottom: 40, borderBottom: `1px solid ${C.border}` }}>
          Autor: <Link href="/o-nas" rel="author" style={{ color: C.primary }}>{OPERATOR_NAME}</Link> (<Link href="/jak-pisu-navody" style={{ color: C.primary }}>jak texty vznikají</Link>) · Publikováno <time dateTime={post.published}>{formatBlogDate(post.published)}</time>
          {post.updated && <> · Aktualizováno <time dateTime={post.updated}>{formatBlogDate(post.updated)}</time></>}
          {sourcesChecked && <> · Zdroje porovnány <time dateTime={sourcesChecked}>{formatBlogDate(sourcesChecked)}</time></>} · {readingMinutes(post)} min čtení
        </div>

        <PostToc blocks={post.blocks} />
        <PostBody blocks={post.blocks} />
        {post.sources && <ArticleSources sources={post.sources} />}
        <AuthorBox />

        <p style={{ fontSize: 13, lineHeight: 1.6, color: C.muted, margin: '24px 0 0' }}>
          Text je obecný přehled, ne daňová ani právní rada. Jak články vznikají a jak je aktualizujeme, popisuje stránka <Link href="/jak-pisu-navody" style={{ color: C.primary }}>Jak píšeme návody</Link>.
        </p>
      </article>

      <section style={{ maxWidth: 760, margin: '0 auto', padding: '16px 24px 32px' }}>
        <div style={{ padding: '32px 32px 36px', borderRadius: 18, border: `1px solid ${C.border}` }}>
          <h2 style={{ fontSize: 26, fontWeight: 600, letterSpacing: -1, lineHeight: 1.15, margin: '0 0 10px' }}>Vystav fakturu online zdarma</h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '0 0 22px' }}>
            Jednorázově v generátoru bez registrace. V účtu máš ve Free plánu neomezeně faktur až pro 5 klientů. Automatické upomínky jsou v Pro.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link
              href="/faktura-online-zdarma"
              className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
              style={{ background: C.primary, color: C.bg, padding: '13px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}
            >
              Vyzkoušej zdarma
            </Link>
            <Link
              href="/sign-up"
              className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
              style={{ background: C.bg, color: C.fg2, padding: '12px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: `1px solid ${C.border}` }}
            >
              Založit účet zdarma
            </Link>
          </div>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: C.muted, margin: '18px 0 0' }}>
            Více o možnostech: <Link href="/faktura-online-zdarma" style={{ color: C.primary }}>faktura online zdarma</Link>, <Link href="/blog/jak-vystavit-fakturu" style={{ color: C.primary }}>jak vystavit fakturu online</Link> a <Link href="/" style={{ color: C.primary }}>faktury online</Link>.
          </p>
        </div>
      </section>

      {related.length > 0 && (
        <section style={{ maxWidth: 760, margin: '0 auto', padding: '32px 24px 112px' }}>
          <div style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, color: C.muted, marginBottom: 16 }}>
            Další články
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            {related.map(r => (
              <Link
                key={r.slug}
                href={`/blog/${r.slug}`}
                style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '16px 0', borderBottom: `1px solid ${C.border}`, textDecoration: 'none', color: C.fg }}
              >
                <span style={{ fontSize: 17, fontWeight: 500 }}>{r.title}</span>
                <span style={{ fontSize: 14, lineHeight: 1.55, color: C.muted }}>{r.description}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
