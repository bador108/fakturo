import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs, faqPage } from '@/components/seo/JsonLd'
import { ArticleSources } from '@/components/blog/ArticleSources'
import { QR_PLATBA_STANDARD } from '@/lib/blog/sources'
import { QrPaymentGenerator } from '@/components/tools/QrPaymentGenerator'
import { ToolCta, ToolHero, ToolSiblings } from '@/components/tools/ToolChrome'
import { TOOL_C, body, h2, link } from '@/components/tools/tool-ui'
import { OG_IMAGE } from '@/i18n/seo'
import { organizationRef } from '@/lib/seo/product'

const URL = 'https://fakturo.online/generator-qr-platby'
const TITLE = 'Generátor QR platby (SPAYD) zdarma – Fakturo'
const DESCRIPTION =
  'Vytvoř QR kód platby z čísla účtu nebo IBAN, částky, variabilního symbolu a zprávy. Stáhni ho jako PNG nebo SVG. Formát QR Platba, bez registrace.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: 'Generátor QR platby', description: DESCRIPTION, url: URL, type: 'website', locale: 'cs_CZ', siteName: 'Fakturo', images: [OG_IMAGE] },
}

const FAQ: [string, string][] = [
  ['Co je QR platba?', 'QR platba je kód ve formátu, který vydala Česká bankovní asociace. Aplikace českých bank z něj předvyplní příkaz k úhradě: účet v IBAN, částku, měnu, variabilní symbol a případně zprávu a splatnost. Částka povinná není; kód bez částky banka otevře s prázdným polem. Zahraniční bankovní aplikace tenhle formát většinou neznají, pro eurovou platbu ze zahraničí slouží SEPA QR.'],
  ['Stačí české číslo účtu, nebo musím zadat IBAN?', 'Stačí české číslo účtu ve tvaru 123456789/0100, případně s předčíslím. Nástroj ho převede na IBAN a zkontroluje kontrolní součet. IBAN můžeš zadat rovnou. Když součet nesedí, kód se nesestaví, aby klient neodeslal platbu na špatný účet. Na faktuře ve Fakturu stačí vyplnit IBAN a QR platba se doplní sama.'],
  ['Jak se kód dostane na fakturu?', 'Ve Fakturu kód nekreslíš ani nevkládáš do PDF. Když v generátoru faktur vyplníš platný IBAN, doklad bude mít QR platbu s částkou k úhradě a variabilním symbolem sám. Tenhle samostatný generátor se hodí, když potřebuješ kód na smlouvu, výzvu k platbě nebo do e-mailu bez faktury. Podrobnosti jsou v článku QR platba na faktuře.'],
  ['Umí kód načíst každá banka?', 'Aplikace českých bank formát QR Platba načítají. Zahraniční bankovní aplikace ho většinou neznají; pro eurovou platbu ze zahraničí slouží jiný formát, SEPA QR. Kód bez částky banka otevře s prázdným polem a klient částku doplní sám. Na fakturu ve Fakturu se kód doplní po vyplnění IBAN.'],
]

export default async function QrPaymentToolPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Generátor QR platby',
    url: URL,
    applicationCategory: 'FinanceApplication',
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
      <JsonLd data={breadcrumbs([{ name: 'Generátor QR platby', path: '/generator-qr-platby' }])} />
      <JsonLd data={faqPage(FAQ)} />

      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '88px 16px 0' }}>
        <ToolHero
          title="Generátor QR platby"
          intro="Generátor sestaví QR kód ve formátu QR Platba (SPAYD), který vydala Česká bankovní asociace. Zadáš české číslo účtu nebo IBAN, volitelně částku, variabilní symbol, zprávu a splatnost, a kód stáhneš jako PNG nebo SVG, bez registrace. Aplikace českých bank z něj předvyplní příkaz. Na fakturu ve Fakturu kód nemusíš vkládat: po vyplnění IBAN se doplní sám."
          note={<>Tenhle nástroj sestaví samostatný kód bez dokladu; kód na faktuře doplní Fakturo samo, jak popisuje stránka <Link href="/qr-platba-na-fakture" style={link}>QR platba na faktuře ve Fakturu</Link>, a obecný výklad formátu je v článku <Link href="/blog/qr-platba-na-fakture" style={link}>QR platba na faktuře</Link>.</>}
        />
        <QrPaymentGenerator />
      </section>

      <article style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 40px' }}>
        <h2 style={h2}>Co v kódu je</h2>
        <p style={body}>
          Formát vydala Česká bankovní asociace pod názvem QR Platba. V kódu je účet ve tvaru IBAN, volitelně částka, měna, variabilní symbol, zpráva pro příjemce a datum splatnosti. Klient kód naskenuje v bankovnictví a jen potvrdí příkaz, takže nepřepisuje číslo účtu ani symbol.
        </p>
        <p style={body}>
          Číslo účtu i IBAN nástroj kontroluje kontrolním součtem. Když součet nesedí, kód se nesestaví. Částka ani splatnost povinné nejsou: kód bez částky banka otevře s prázdným polem a klient částku doplní sám.
        </p>

        <h2 style={h2}>Kdy použít tenhle generátor a kdy fakturu</h2>
        <p style={body}>
          Samostatný kód se hodí na smlouvu, výzvu k platbě nebo do e-mailu, kde faktura není. Na daňový doklad je pohodlnější{' '}
          <Link href="/faktura-online-zdarma" style={link}>vystavit fakturu v generátoru</Link>
          : po vyplnění IBAN se QR platba doplní sama a částka v kódu odpovídá částce k úhradě. Podrobnosti jsou v článku{' '}
          <Link href="/blog/qr-platba-na-fakture" style={link}>QR platba na faktuře</Link>.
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
        <ToolSiblings current="/generator-qr-platby" />
        <ArticleSources sources={[QR_PLATBA_STANDARD]} />
      </article>

      <ToolCta
        title="QR platbu doplní i faktura ve Fakturu"
        text="Vyplň dodavatele, odběratele a položky. S vyplněným IBAN bude na PDF kód s částkou a variabilním symbolem. Účet není potřeba."
        primaryHref="/faktura-online-zdarma"
        primaryLabel="Vystavit fakturu zdarma"
      />
    </div>
  )
}
