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

// Jedna věta ke každé kategorii: co v ní čtenář najde.
const CATEGORY_NOTES: Record<string, string> = {
  'Základy fakturace': 'Jak fakturu vystavit, co na ni patří, jak ji číslovat a odkud stáhnout vzor.',
  'Šablony a nástroje': 'Faktura z mobilu, srovnání fakturačních programů a novinky ve Fakturu.',
  'DPH': 'Kdy se stát plátcem, jak fakturovat bez DPH nebo do zahraničí a jak opravit daňový doklad.',
  'Platby a upomínky': 'Splatnost, variabilní symbol, QR platba, párování plateb a postup od upomínky po vymáhání.',
  'Zakázky a klienti': 'Cenová nabídka, faktura pro fyzickou osobu bez IČO a faktura v angličtině.',
  'Automatizace': 'Předání dokladů účetní a pravidelná fakturace.',
  'Daně a odvody': 'Paušální daň, odvody OSVČ a daňová evidence v roce 2026.',
  'Výdaje': 'Jak evidovat výdaje a hlídat účtenky.',
}

// Přímý výběr praktického návodu nebo nástroje před seznamem všech článků.
const START_HERE = [
  { href: '/blog/vzor-faktury', title: 'Vzory faktur ke stažení', text: 'Faktura plátce i neplátce DPH v PDF, Wordu a Excelu.' },
  { href: '/blog/faktura-neplatce-dph', title: 'Faktura pro neplátce DPH', text: 'Vzor běžné tuzemské faktury a kontrola údajů před odesláním.' },
  { href: '/blog/faktura-bez-dph', title: 'Faktura bez DPH: jaký režim zvolit', text: 'Neplátce, přenesená daňová povinnost a další důvody fakturace bez české DPH.' },
  { href: '/faktura-online-zdarma', title: 'Generátor faktur zdarma', text: 'Vyplň dodavatele, odběratele a položky a stáhni PDF bez registrace.' },
  { href: '/faktura-online-zdarma', title: 'Faktura online zdarma', text: 'Co můžeš vystavit bez účtu a co získáš s účtem zdarma.' },
  { href: '/', title: 'Správa faktur a úhrad', text: 'Jak ukládat klienty, sledovat splatnosti a přiřazovat platby.' },
  { href: '/blog/nalezitosti-faktury', title: 'Náležitosti faktury', text: 'Přehled údajů pro plátce i neplátce DPH s odkazy na zdroje.' },
  { href: '/kalkulacka-dph', title: 'Kalkulačka DPH', text: 'Cena bez DPH na cenu s DPH a obráceně, sazby 21 % a 12 %.' },
]

export default async function BlogIndexPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)
  // Výpis, kategorie, JSON-LD i počet článků vycházejí ze stejného seznamu: jen články, které jsou v indexu.
  // Článek s noindex zůstává dostupný přímo na své adrese, ale z blogu na něj neodkazujeme.
  const indexable = posts.filter(post => !post.noindex)
  const groups = postsByCategory()
    .map(g => ({ ...g, posts: g.posts.filter(post => !post.noindex) }))
    .filter(g => g.posts.length > 0)
  // Nejnovější změna mezi články, které jsou v indexu; stejné datum jde do dateModified v CollectionPage.
  const newest = indexable.map(lastModified).sort().at(-1) ?? ''

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Blog Fakturo',
    description: DESCRIPTION,
    url: URL,
    inLanguage: 'cs',
    dateModified: newest,
    isPartOf: { '@type': 'WebSite', name: 'Fakturo', url: 'https://fakturo.online' },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: indexable.map((post, i) => ({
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
            Blog o fakturaci pro OSVČ: vzory, DPH a upomínky
          </h1>
          <p style={{ fontSize: 18, lineHeight: 1.65, color: C.muted, margin: 0 }}>
            Průvodci fakturací, DPH a daněmi pro OSVČ a malé firmy. Jak vystavit fakturu, co na ni patří, jak fakturovat do zahraničí a jak dostat zaplaceno včas.
          </p>
        </div>
        <div style={{ maxWidth: 680, marginTop: 28 }}>
          <p style={{ fontSize: 17, lineHeight: 1.7, color: C.fg2, margin: '0 0 16px' }}>
            Blog je určený hlavně OSVČ a malým firmám v Česku, které vystavují faktury samy nebo je předávají účetní. Jako autor je u článků uveden provozovatel webu Fakturo. Právní a daňová témata opíráme o znění předpisů a oficiální stránky a u zdrojů uvádíme datum, kdy jsme údaje se zdrojem porovnali. Datum aktualizace měníme jen tehdy, když se v článku změní věcný údaj. Texty jsou obecný přehled, ne daňová ani právní rada, a nenahrazují účetní. Články jsou seřazené podle témat: kdo začíná, projde si tři kroky níže, kdo hledá konkrétní věc, skočí rovnou do kategorie. Jak články vznikají, popisuje stránka <Link href="/jak-pisu-navody" style={{ color: C.primary }}>Jak píšeme návody</Link>.
          </p>
          <div style={{ padding: '20px 24px', borderRadius: 14, background: C.soft, border: `1px solid ${C.border}` }}>
            <h2 style={{ fontSize: 20, fontWeight: 600, letterSpacing: -0.4, margin: '0 0 12px' }}>Začni tady: 3 kroky pro začínající OSVČ</h2>
            <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 10, fontSize: 16, lineHeight: 1.65, color: C.fg2 }}>
              <li>
                První faktura: projdi si návod <Link href="/blog/jak-vystavit-fakturu" style={{ color: C.primary }}>jak vystavit fakturu jako OSVČ</Link> a stáhni si <Link href="/blog/vzor-faktury" style={{ color: C.primary }}>vzor faktury v PDF, Wordu nebo Excelu</Link>.
              </li>
              <li>
                Náležitosti: zkontroluj, co na dokladu nesmí chybět, v článku <Link href="/blog/nalezitosti-faktury" style={{ color: C.primary }}>náležitosti faktury pro plátce i neplátce DPH</Link>.
              </li>
              <li>
                DPH: zjisti, <Link href="/blog/kdy-se-stat-platcem-dph" style={{ color: C.primary }}>kdy se OSVČ musí stát plátcem DPH</Link>. Dokud jsi neplátce, vystavuj doklady podle článku <Link href="/blog/faktura-neplatce-dph" style={{ color: C.primary }}>faktura neplátce DPH</Link>.
              </li>
            </ol>
          </div>
          <p style={{ fontSize: 14, color: C.muted, margin: '16px 0 0' }}>
            Naposledy aktualizováno: <time dateTime={newest}>{formatBlogDate(newest)}</time> · {indexable.length} článků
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
          <h2 style={{ fontSize: 30, fontWeight: 600, letterSpacing: -1, lineHeight: 1.2, margin: CATEGORY_NOTES[group.category] ? '0 0 8px' : '0 0 20px' }}>{group.category}</h2>
          {CATEGORY_NOTES[group.category] && (
            <p style={{ fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '0 0 20px', maxWidth: 680 }}>{CATEGORY_NOTES[group.category]}</p>
          )}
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
