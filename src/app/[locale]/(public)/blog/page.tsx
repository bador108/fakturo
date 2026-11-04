import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs } from '@/components/seo/JsonLd'
import { OG_IMAGE } from '@/i18n/seo'
import { posts, postsByCategory, readingMinutes, formatBlogDate, anchorId, lastModified } from '@/lib/blog'

// Blog je o českých předpisech (DPH, OSVČ) a existuje jen česky.

const URL = 'https://fakturo.online/blog'
const TITLE = 'Blog o fakturaci, DPH a daních pro OSVČ – Fakturo'
const DESCRIPTION =
  'Průvodci fakturací pro OSVČ a malé firmy: vzor faktury, náležitosti, DPH, faktura do zahraničí, splatnost, upomínky a paušální daň 2026. Srozumitelně a s příklady.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, type: 'website', locale: 'cs_CZ', siteName: 'Fakturo', images: [OG_IMAGE] },
}

const C = {
  bg: '#ffffff', fg: '#0c0c0e', fg2: '#1f1f23', muted: '#6b7280', border: '#ececef', primary: '#15803d', soft: '#fafafa',
}
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }

// Přímý výběr praktického návodu nebo nástroje před seznamem všech článků.
const START_HERE = [
  { href: '/blog/vzor-faktury', title: 'Vzory faktur ke stažení', text: 'Faktura plátce i neplátce DPH v PDF, Wordu a Excelu.' },
  { href: '/blog/faktura-neplatce-dph', title: 'Faktura pro neplátce DPH', text: 'Vzor běžné tuzemské faktury a kontrola údajů před odesláním.' },
  { href: '/blog/faktura-bez-dph', title: 'Faktura bez DPH: jaký režim zvolit', text: 'Neplátce, přenesená daňová povinnost a další důvody fakturace bez české DPH.' },
  { href: '/generator', title: 'Generátor faktur zdarma', text: 'Vyplň dodavatele, odběratele a položky a stáhni PDF bez registrace.' },
  { href: '/faktura-online-zdarma', title: 'Faktura online zdarma', text: 'Co můžeš vystavit bez účtu a co získáš s účtem zdarma.' },
  { href: '/faktury-online', title: 'Správa faktur a úhrad', text: 'Jak ukládat klienty, sledovat splatnosti a přiřazovat platby.' },
  { href: '/blog/nalezitosti-faktury', title: 'Náležitosti faktury', text: 'Přehled údajů pro plátce i neplátce DPH s odkazy na zdroje.' },
  { href: '/kalkulacka-dph', title: 'Kalkulačka DPH', text: 'Cena bez DPH na cenu s DPH a obráceně, sazby 21 % a 12 %.' },
]

export default async function BlogIndexPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)
  const groups = postsByCategory()

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Blog Fakturo',
    description: DESCRIPTION,
    url: URL,
    inLanguage: 'cs',
    isPartOf: { '@type': 'WebSite', name: 'Fakturo', url: 'https://fakturo.online' },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: posts.map((post, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${URL}/${post.slug}`,
        name: post.title,
      })),
    },
  }

  return (
    <div style={{ background: C.bg, color: C.fg }}>
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={breadcrumbs([{ name: 'Blog', path: '/blog' }])} />

      <section style={{ ...cont, padding: '96px 32px 40px' }}>
        <div style={{ maxWidth: 680 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>Blog</div>
          <h1 style={{ fontWeight: 600, fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 0 24px' }}>
            Fakturace srozumitelně
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.65, color: C.muted, margin: 0 }}>
            Průvodci fakturací, DPH a daněmi pro OSVČ a malé firmy. Jak vystavit fakturu, co na ni patří, jak fakturovat do zahraničí a jak dostat zaplaceno včas.
          </p>
        </div>
        <nav aria-label="Kategorie" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 32 }}>
          {groups.map(g => (
            <a
              key={g.category}
              href={`#${anchorId(g.category)}`}
              style={{ fontSize: 14, fontWeight: 500, color: C.fg2, textDecoration: 'none', padding: '8px 14px', borderRadius: 999, border: `1px solid ${C.border}`, background: C.soft }}
            >
              {g.category} <span style={{ color: C.muted }}>{g.posts.length}</span>
            </a>
          ))}
        </nav>
      </section>

      <section aria-labelledby="nastroje" style={{ ...cont, padding: '0 32px 56px' }}>
        <h2 id="nastroje" style={{ fontSize: 14, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, color: C.muted, margin: '0 0 16px' }}>Vzory, návody a nástroje pro první fakturu</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {START_HERE.map(tool => (
            <Link
              key={tool.href}
              href={tool.href}
              className="transition-transform duration-200 ease-out hover:-translate-y-0.5"
              style={{ display: 'block', padding: '20px 22px', borderRadius: 14, background: 'rgba(22,163,74,0.06)', border: '1px solid rgba(22,163,74,0.22)', textDecoration: 'none', color: C.fg }}
            >
              <h3 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 4px' }}>{tool.title}</h3>
              <div style={{ fontSize: 14, lineHeight: 1.55, color: C.muted }}>{tool.text}</div>
            </Link>
          ))}
        </div>
      </section>

      {groups.map((group, gi) => (
        <section
          key={group.category}
          id={anchorId(group.category)}
          style={{ ...cont, padding: gi === groups.length - 1 ? '0 32px 112px' : '0 32px 56px', scrollMarginTop: 96 }}
        >
          <h2 style={{ fontSize: 30, fontWeight: 600, letterSpacing: -1, lineHeight: 1.2, margin: '0 0 20px' }}>{group.category}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {group.posts.map(post => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="transition-transform duration-200 ease-out hover:-translate-y-0.5"
                style={{
                  display: 'flex', flexDirection: 'column', gap: 12, padding: 28, borderRadius: 16,
                  border: `1px solid ${C.border}`, background: C.bg, textDecoration: 'none', color: C.fg,
                }}
              >
                <h3 style={{ fontSize: 22, fontWeight: 600, letterSpacing: -0.6, lineHeight: 1.25, margin: 0 }}>{post.title}</h3>
                <p style={{ fontSize: 15, lineHeight: 1.6, color: C.muted, margin: 0, flex: 1 }}>{post.description}</p>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>
                  {formatBlogDate(lastModified(post))} · {readingMinutes(post)} min čtení
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
