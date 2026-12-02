import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs, faqPage } from '@/components/seo/JsonLd'
import { ArticleSources } from '@/components/blog/ArticleSources'
import { VAT_RATES } from '@/lib/blog/sources'
import { VatCalculator } from '@/components/tools/VatCalculator'
import { AppScreenshot } from '@/components/seo/AppScreenshot'
import { OG_IMAGE } from '@/i18n/seo'
import { formatKc, vatFromNet } from '@/lib/vat'
import { organizationRef } from '@/lib/seo/product'

// Kalkulačka počítá s českými sazbami DPH, proto existuje jen česky (jako blog).

const URL = 'https://fakturo.online/kalkulacka-dph'
const TITLE = 'Kalkulačka DPH 2026: výpočet 21 % a 12 % zdarma – Fakturo'
const DESCRIPTION =
  'Spočítej DPH online zdarma. Kalkulačka převede cenu bez DPH na cenu s DPH a obráceně pro sazby 21 %, 12 % i vlastní. Se vzorcem, příklady a tabulkou.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: 'Kalkulačka DPH 2026', description: DESCRIPTION, url: URL, type: 'website', locale: 'cs_CZ', siteName: 'Fakturo', images: [OG_IMAGE] },
}

const FAQ: [string, string][] = [
  ['Jak vypočítat cenu s DPH?', 'Cenu bez DPH vynásob číslem 1,21 při sazbě 21 %, nebo 1,12 při sazbě 12 %. Z 10 000 Kč bez DPH je při 21 % cena s DPH 12 100 Kč, při 12 % 11 200 Kč. U faktury s více sazbami se daň počítá zvlášť. Vzorec vychází z § 36 a § 37 zákona o DPH.'],
  ['Jak vypočítat cenu bez DPH z ceny s DPH?', 'Cenu s DPH vyděl číslem 1,21 při sazbě 21 %, nebo 1,12 při sazbě 12 %. Z 12 100 Kč s DPH 21 % vyjde základ 10 000 Kč. Stejný výsledek dá vzorec daň = cena s DPH × sazba / (100 + sazba). Zaokrouhlený koeficient 0,1736 se od dubna 2019 nepoužívá.'],
  ['Jak spočítat DPH z ceny s DPH?', 'DPH = cena s DPH × sazba / (100 + sazba). Při sazbě 21 % je to cena × 21 / 121, z 12 100 Kč tedy 2 100 Kč. Stejný základ dostaneš, když cenu s DPH vydělíš číslem 1,21. Zaokrouhlený koeficient 0,1736 se od dubna 2019 nepoužívá.'],
  ['Jaké jsou sazby DPH v roce 2026?', 'V roce 2026 je v Česku základní sazba 21 % a snížená sazba 12 %, podle § 47 zákona o DPH a jeho příloh. Dvě snížené sazby 10 % a 15 % se v roce 2024 sloučily do jedné 12 %. Zařazení konkrétního zboží nebo služby určuje zákon, ne kalkulačka. Neplátce daň nevyčísluje; osvobození ani reverse charge nejsou nulová sazba.'],
  ['Kolik je DPH z 1 000 Kč?', 'Při sazbě 21 % je DPH z 1 000 Kč bez DPH 210 Kč a cena s DPH 1 210 Kč. Při sazbě 12 % je DPH 120 Kč a cena s DPH 1 120 Kč. Stejný výpočet umí kalkulačka nahoře na této stránce pro jakoukoli částku a sazbu.'],
  ['Musím počítat DPH, když nejsem plátce?', 'Ne. Běžný tuzemský neplátce DPH na faktuře daň neuvádí a nesmí ji vyčíslit; jinak by ji mohl muset odvést. Fakturuje jednu cenu. Poznámka, že dodavatel není plátcem DPH, zákon nevyžaduje, ale odběrateli to vysvětlí. Jak má taková faktura vypadat, popisuje článek o faktuře pro neplátce DPH.'],
]

const EXAMPLES = [1_000, 5_000, 10_000, 20_000, 50_000, 100_000]

const C = { fg: '#0c0c0e', fg2: '#1f1f23', muted: '#6b7280', border: '#ececef', primary: '#15803d', soft: '#fafafa' }
const h2 = { fontSize: 28, fontWeight: 600, letterSpacing: -1, lineHeight: 1.2, color: C.fg, margin: '56px 0 16px' } as const
const body = { fontSize: 17, lineHeight: 1.75, color: C.fg2, margin: '0 0 16px' } as const
const link = { color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 } as const
const th = { textAlign: 'right', padding: '10px 12px', fontWeight: 600, color: C.fg, borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap' } as const
const td = { textAlign: 'right', padding: '10px 12px', borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const

export default async function VatCalculatorPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale(locale)

  const appJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Kalkulačka DPH',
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
    <div style={{ background: '#ffffff', color: C.fg }}>
      <JsonLd data={appJsonLd} />
      <JsonLd data={breadcrumbs([{ name: 'Kalkulačka DPH', path: '/kalkulacka-dph' }])} />
      <JsonLd data={faqPage(FAQ)} />

      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '88px 16px 0' }}>
        <div style={{ maxWidth: 720 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>Nástroj zdarma</div>
          <h1 style={{ fontWeight: 600, fontSize: 'clamp(2.3rem, 5vw, 4rem)', lineHeight: 1.04, letterSpacing: -2.5, margin: '0 0 20px' }}>
            Kalkulačka DPH 2026
          </h1>
          <p style={{ fontSize: 19, lineHeight: 1.6, color: C.muted, margin: '0 0 36px' }}>
            Kalkulačka spočítá DPH z ceny bez daně i z ceny s daní. V Česku v roce 2026 platí základní sazba 21 % a snížená 12 % podle § 47 zákona o DPH. Cenu s DPH dostaneš vynásobením základu číslem 1,21 nebo 1,12. Daň z ceny s DPH je částka × sazba / (100 + sazba). Neplátce daň na faktuře nevyčísluje.
          </p>
        </div>
        <VatCalculator />
        <p style={{ ...body, fontSize: 16, margin: '20px 0 0' }}>
          Máš částku spočítanou? <Link href="/faktura-online-zdarma" style={link}>Vystav fakturu zdarma v generátoru</Link>. Přidej položky, sazbu a stáhni PDF bez registrace. Když je jedna strana plátce a druhá ne, stejná částka bez DPH může pro odběratele znamenat jiný náklad, viz <Link href="/blog/faktura-mezi-platcem-a-neplatcem-dph" style={link}>faktura mezi plátcem a neplátcem DPH</Link>.
        </p>
      </section>

      <article style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 40px' }}>
        <h2 style={h2}>Jak se počítá DPH</h2>
        <p style={body}>
          <strong>Z ceny bez DPH:</strong> DPH = cena bez DPH × sazba / 100. Cena s DPH je součet obou. Příklad: 10 000 Kč × 21 / 100 = 2 100 Kč DPH, cena s DPH je 12 100 Kč.
        </p>
        <p style={body}>
          <strong>Z ceny s DPH:</strong> DPH = cena s DPH × sazba / (100 + sazba). Příklad: 12 100 Kč × 21 / 121 = 2 100 Kč DPH, cena bez DPH je 10 000 Kč. Tenhle vzorec platí od dubna 2019, kdy se přestal používat zaokrouhlený koeficient 0,1736, se kterým výsledek občas o pár haléřů nesouhlasil.
        </p>
        <p style={body}>
          DPH se na faktuře uvádí s přesností na haléře a u faktury s více položkami se počítá zvlášť pro každou sazbu. Co všechno musí faktura plátce obsahovat, popisuje článek <Link href="/blog/nalezitosti-faktury" style={link}>náležitosti faktury</Link>.
        </p>

        {/* Skutečný snímek z appky, smyšlená data. Návrh popisku – nutná lidská kontrola. */}
        <AppScreenshot
          src="/screenshots/kalkulacka-dph/faktura-dve-sazby-dph.webp" width={1600} height={536}
          alt="Faktura plátce DPH v účtu Fakturo se dvěma položkami: workshop 10 000 Kč se sazbou 21 % a ubytování lektora 2 500 Kč se sazbou 12 %, v souhrnu základ 12 500 Kč, DPH 12 % 300 Kč, DPH 21 % 2 100 Kč a celkem 14 900 Kč"
          caption="Faktura se dvěma sazbami v účtu Fakturo. Souhrn rozepíše DPH zvlášť pro 12 % a 21 %."
        />

        <h2 style={h2}>Sazby DPH v roce 2026</h2>
        <ul style={{ ...body, paddingLeft: 22, listStyle: 'disc', display: 'grid', gap: 6 }}>
          <li><strong>21 %</strong> – základní sazba pro většinu zboží a služeb, včetně práce většiny freelancerů a řemeslníků</li>
          <li><strong>12 %</strong> – snížená sazba, například pro potraviny, ubytování, léky, vodné a stočné nebo veřejnou dopravu</li>
          <li><strong>Neplátce DPH</strong> – u běžného tuzemského plnění daň nevyčísluje. Nejde o sazbu DPH.</li>
          <li><strong>Osvobozené plnění</strong> – samostatný režim podle zákona o DPH. Nárok na odpočet záleží na druhu osvobození.</li>
          <li><strong>Přenesená daňová povinnost</strong> – daň za splnění zákonných podmínek přiznává odběratel. Není to osvobození ani nulová sazba. Více v článku <Link href="/blog/prenesena-danova-povinnost" style={link}>reverse charge</Link>.</li>
        </ul>

        <h2 style={h2}>Tabulka cen bez DPH a s DPH</h2>
        <div style={{ overflowX: 'auto', border: `1px solid ${C.border}`, borderRadius: 14 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15, color: C.fg2 }}>
            <caption style={{ captionSide: 'bottom', textAlign: 'left', padding: '10px 12px', fontSize: 13, color: C.muted }}>
              Výpočet DPH pro běžné částky při sazbách 21 % a 12 %.
            </caption>
            <thead style={{ background: C.soft }}>
              <tr>
                <th scope="col" style={th}>Bez DPH</th>
                <th scope="col" style={th}>DPH 21 %</th>
                <th scope="col" style={th}>S DPH 21 %</th>
                <th scope="col" style={th}>DPH 12 %</th>
                <th scope="col" style={th}>S DPH 12 %</th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLES.map(net => {
                const a = vatFromNet(net, 21)
                const b = vatFromNet(net, 12)
                return (
                  <tr key={net}>
                    <th scope="row" style={{ ...td, fontWeight: 600, color: C.fg }}>{formatKc(net, true)}</th>
                    <td style={td}>{formatKc(a.vat, true)}</td>
                    <td style={td}>{formatKc(a.gross, true)}</td>
                    <td style={td}>{formatKc(b.vat, true)}</td>
                    <td style={td}>{formatKc(b.gross, true)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <h2 style={h2}>Když nejsi plátce DPH</h2>
        <p style={body}>
          Neplátce DPH neúčtuje a na faktuře ji vyčíslit nesmí, jinak by ji mohl muset odvést. Jak vypadá jeho faktura, ukazuje <Link href="/blog/faktura-neplatce-dph" style={link}>vzor faktury pro neplátce DPH</Link>. Pro povinné plátcovství se sleduje obrat v tuzemsku za kalendářní rok a dva limity: 2 000 000 Kč a 2 536 500 Kč. Liší se okamžikem vzniku plátcovství, viz <Link href="/blog/kdy-se-stat-platcem-dph" style={link}>kdy se stát plátcem DPH</Link>.
        </p>
        <p style={body}>
          Fakturuješ v eurech? Plátce uvádí výši daně i v české měně. Postup přepočtu a kurz ČNB popisuje <Link href="/blog/faktura-v-eurech" style={link}>faktura v cizí měně</Link>.
        </p>

        <section style={{ margin: '56px 0 8px' }}>
          <h2 style={{ ...h2, margin: '0 0 16px' }}>Časté otázky</h2>
          <div style={{ borderTop: `1px solid ${C.border}` }}>
            {FAQ.map(([q, a]) => (
              <div key={q} style={{ padding: '18px 0', borderBottom: `1px solid ${C.border}` }}>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: C.fg, margin: '0 0 6px', lineHeight: 1.4 }}>{q}</h3>
                <p style={{ ...body, fontSize: 16, margin: 0 }}>{a}</p>
              </div>
            ))}
          </div>
        </section>
        <ArticleSources sources={[VAT_RATES]} />
      </article>

      <section style={{ maxWidth: 760, margin: '0 auto', padding: '16px 16px 112px' }}>
        <div style={{ padding: '32px 28px 36px', borderRadius: 18, border: `1px solid ${C.border}` }}>
          <h2 style={{ fontSize: 26, fontWeight: 600, letterSpacing: -1, lineHeight: 1.15, margin: '0 0 10px' }}>DPH na faktuře spočítá Fakturo</h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '0 0 22px' }}>
            Zadáš položky a sazby a generátor rozepíše základ a DPH po sazbách. S vyplněným IBAN přidá QR platbu. Hotové PDF si stáhneš bez registrace.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link
              href="/faktura-online-zdarma"
              className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
              style={{ background: C.primary, color: '#ffffff', padding: '13px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}
            >
              Vystavit fakturu zdarma
            </Link>
            <Link
              href="/sign-up"
              className="transition-transform duration-150 ease-out hover:-translate-y-0.5"
              style={{ background: '#ffffff', color: C.fg2, padding: '12px 22px', borderRadius: 10, fontSize: 15, fontWeight: 600, textDecoration: 'none', border: `1px solid ${C.border}` }}
            >
              Založit účet
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
