import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs, faqPage } from '@/components/seo/JsonLd'
import { ArticleSources } from '@/components/blog/ArticleSources'
import { ARES_REGISTER } from '@/lib/blog/sources'
import { AresLookup } from '@/components/tools/AresLookup'
import { ToolCta, ToolHero, ToolSiblings } from '@/components/tools/ToolChrome'
import { TOOL_C, body, h2, link } from '@/components/tools/tool-ui'
import { OG_IMAGE } from '@/i18n/seo'
import { organizationRef } from '@/lib/seo/product'

const URL = 'https://fakturo.online/vyhledavani-ico'
const TITLE = 'Vyhledávání firmy podle IČO (ARES) zdarma – Fakturo'
const DESCRIPTION =
  'Najdi českou firmu podle IČO v registru ARES. Zobrazí se název, adresa, DIČ a právní forma. Údaje zkontroluj, než je použiješ na faktuře.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: 'Vyhledávání firmy podle IČO', description: DESCRIPTION, url: URL, type: 'website', locale: 'cs_CZ', siteName: 'Fakturo', images: [OG_IMAGE] },
}

const FAQ: [string, string][] = [
  ['Odkud údaje jsou?', 'Z veřejného registru ARES, který spravuje stát. Nástroj čte název, sídlo, DIČ a právní formu. Neukládá hledané IČO do účtu Fakturo.'],
  ['Proč mám údaje po načtení kontrolovat?', 'Registr se může o pár dní zpozdit za zápisem v obchodním nebo živnostenském rejstříku. Na fakturu patří aktuální údaje, které sedí s realitou.'],
  ['Najdu tu i zahraniční firmu?', 'Ne. ARES eviduje české ekonomické subjekty. Zahraniční DIČ se ověřuje v systému VIES, ve Fakturu až v přihlášeném účtu.'],
  ['Jak údaje přenesu na fakturu?', 'Po vyhledání zvolíš „Vystav fakturu této firmě“. Otevře se generátor faktur a předvyplní odběratele. Údaje znovu zkontroluj a doplň položky.'],
]

export default async function AresLookupPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Vyhledávání firmy podle IČO',
    url: URL,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    inLanguage: 'cs',
    isAccessibleForFree: true,
    description: DESCRIPTION,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'CZK' },
    provider: organizationRef(),
  }

  return (
    <div style={{ background: '#ffffff', color: TOOL_C.fg }}>
      <JsonLd data={appJsonLd} />
      <JsonLd data={breadcrumbs([{ name: 'Vyhledávání firmy podle IČO', path: '/vyhledavani-ico' }])} />
      <JsonLd data={faqPage(FAQ)} />

      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '88px 16px 0' }}>
        <ToolHero
          title="Vyhledávání firmy podle IČO"
          intro="Zadej IČO české firmy. Nástroj se zeptá veřejného registru ARES a vypíše název, sídlo, DIČ a právní formu. Údaje vždy zkontroluj, než je dáš na fakturu."
        />
        <AresLookup />
      </section>

      <article style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 40px' }}>
        <h2 style={h2}>Co ARES umí a co ne</h2>
        <p style={body}>
          ARES je státní přehled ekonomických subjektů. Podle IČO z něj jde načíst obchodní jméno, adresu sídla, DIČ, pokud je v registru zapsané, a právní formu. Není to výpis z obchodního rejstříku ani potvrzení o plátcovství DPH k dnešnímu dni. DIČ na faktuře plátce proto ještě ověř.
        </p>
        <p style={body}>
          Stejné vyhledání je i ve{' '}
          <Link href="/faktura-online-zdarma" style={link}>generátoru faktur</Link>
          {' '}a v přihlášeném účtu u klienta. Samostatná stránka se hodí, když potřebuješ údaje ověřit dřív, než začneš doklad vyplňovat. Jak fakturu sestavit krok za krokem popisuje článek{' '}
          <Link href="/blog/jak-vystavit-fakturu" style={link}>jak vystavit fakturu</Link>.
        </p>

        <section style={{ margin: '56px 0 8px' }}>
          <h2 style={{ ...h2, margin: '0 0 16px' }}>Časté otázky</h2>
          <div style={{ borderTop: `1px solid ${TOOL_C.border}` }}>
            {FAQ.map(([q, a]) => (
              <div key={q} style={{ padding: '18px 0', borderBottom: `1px solid ${TOOL_C.border}` }}>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: TOOL_C.fg, margin: '0 0 6px', lineHeight: 1.4 }}>{q}</h3>
                <p style={{ ...body, fontSize: 16, margin: 0 }}>{a}</p>
              </div>
            ))}
          </div>
        </section>
        <ToolSiblings current="/vyhledavani-ico" />
        <ArticleSources sources={[ARES_REGISTER]} />
      </article>

      <ToolCta
        title="Načtené údaje rovnou na fakturu"
        text="V generátoru vyplníš IČO odběratele a načteš je z ARESu stejným způsobem. Položky, splatnost a PDF máš na jednom místě, bez účtu."
        primaryHref="/faktura-online-zdarma"
        primaryLabel="Vystavit fakturu zdarma"
      />
    </div>
  )
}
