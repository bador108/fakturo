import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs, faqPage } from '@/components/seo/JsonLd'
import { ArticleSources } from '@/components/blog/ArticleSources'
import { ACCOUNTING_ACT, CIVIL_CODE, VAT_ACT } from '@/lib/blog/sources'
import { InvoiceTemplateDownloads } from '@/components/tools/InvoiceTemplateDownloads'
import { ToolCta, ToolHero, ToolSiblings } from '@/components/tools/ToolChrome'
import { TOOL_C, body, h2, link } from '@/components/tools/tool-ui'
import { OG_IMAGE } from '@/i18n/seo'
import { organizationRef } from '@/lib/seo/product'

const URL = 'https://fakturo.online/sablony-faktur'
const TITLE = 'Šablony faktur ke stažení: Word, Excel a PDF – Fakturo'
const DESCRIPTION =
  'Šablony faktur pro plátce i neplátce DPH ve Wordu, Excelu a PDF. Zálohová faktura taky. Vyplněné ukázky i upravitelné soubory, zdarma ke stažení.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: 'Šablony faktur ke stažení', description: DESCRIPTION, url: URL, type: 'website', locale: 'cs_CZ', siteName: 'Fakturo', images: [OG_IMAGE] },
}

const FAQ: [string, string][] = [
  ['Jaký soubor mám stáhnout?', 'Když nejsi plátce DPH, vezmi vzor neplátce. Plátce potřebuje daňový doklad s rekapitulací DPH. Zálohovou fakturu použij jen jako žádost o platbu předem, ne jako doklad k přijaté platbě.'],
  ['Čím se liší PDF, Word a Excel?', 'PDF je vyplněná ukázka k nahlédnutí. Word se hodí k úpravě textu, součty počítáš sám. Excel sčítá položky a u plátce spočítá DPH. Před odesláním údaje i součet zkontroluj.'],
  ['Jsou ve vzoru povinné náležitosti?', 'Ano, vzory obsahují údaje, které česká faktura typicky musí mít: dodavatele a odběratele, IČO, u plátce DIČ a daňový základ, datumy, číslo dokladu, položky a součet. Vzorové jméno, adresu a číslo nahraď vlastními.'],
  ['Kdy je pohodlnější online generátor?', 'Když nechceš hlídat součty a chceš na doklad QR platbu. V generátoru faktur vyplníš údaje, stáhneš PDF a účet k tomu není potřeba.'],
]

export default async function InvoiceTemplatesPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Šablony faktur ke stažení',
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
      <JsonLd data={breadcrumbs([{ name: 'Šablony faktur ke stažení', path: '/sablony-faktur' }])} />
      <JsonLd data={faqPage(FAQ)} />

      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '88px 16px 0' }}>
        <ToolHero
          title="Šablony faktur ke stažení"
          intro="Stáhni vzor faktury pro plátce DPH, neplátce nebo zálohu. PDF je vyplněná ukázka, Word a Excel slouží k úpravě. Před odesláním nahraď vzorové údaje vlastními."
          note={<>Tady jsou soubory ke stažení na jednom místě; který vzor se hodí k tvé situaci a jak ho vyplnit, vysvětluje článek <Link href="/blog/vzor-faktury" style={link}>vzor faktury: PDF, Word a Excel</Link>.</>}
        />
        <InvoiceTemplateDownloads />
        <p style={{ ...body, fontSize: 16, margin: '20px 0 0' }}>
          Který soubor se hodí ke které situaci a jak šablonu vyplnit, je podrobněji v článku{' '}
          <Link href="/blog/vzor-faktury" style={link}>vzor faktury</Link>.
          Počítání DPH si můžeš ověřit v{' '}
          <Link href="/kalkulacka-dph" style={link}>kalkulačce DPH</Link>.
        </p>
      </section>

      <article style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 40px' }}>
        <h2 style={h2}>Co ve vzoru zkontrolovat</h2>
        <p style={body}>
          Ukázkové jméno, adresa, IČO, číslo faktury a účet ve staženém souboru jsou vymyšlené. Před odesláním je celé nahraď. Číslo dokladu musí sedět s tvou řadou, ne s číslem ve vzoru. U plátce zkontroluj sazby, základ daně a součet DPH. Neplátce DPH na faktuře nevyčísluje.
        </p>
        <p style={body}>
          Když nechceš soubor upravovat v počítači, vystav doklad v{' '}
          <Link href="/faktura-online-zdarma" style={link}>generátoru faktur zdarma</Link>
          . S vyplněným IBAN bude na PDF i QR platba. Rozdíly mezi Wordem a Excelem popisuje článek{' '}
          <Link href="/blog/vzor-faktury" style={link}>faktura v Excelu a Wordu</Link>.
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
        <ToolSiblings current="/sablony-faktur" />
        <ArticleSources sources={[VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE]} />
      </article>

      <ToolCta
        title="Fakturu můžeš vystavit i bez šablony"
        text="Vyplň dodavatele, odběratele a položky v generátoru. Součty se spočítají samy, PDF stáhneš bez registrace. S IBANem bude na dokladu QR platba."
        primaryHref="/faktura-online-zdarma"
        primaryLabel="Vystavit fakturu zdarma"
      />
    </div>
  )
}
