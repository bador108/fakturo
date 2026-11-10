import React from 'react'
import { Check } from 'lucide-react'
import type { Metadata } from 'next'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { OG_IMAGE, alternates, localeCountry, localizedPath } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { demoAmount, formatMoney } from '@/lib/money'
import { PricingSection } from '@/components/PricingSection'
import { AuthLink, HeroAuthLinks } from '@/components/home/HomeAuthLinks'
import { SiteNav } from '@/components/layout/SiteNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { JsonLd } from '@/components/seo/JsonLd'
import { ProductLinks } from '@/components/seo/ProductLinks'
import { HomeGuidesCs } from '@/components/home/HomeGuidesCs'
import { HomeGuidesEn } from '@/components/home/HomeGuidesEn'
import { ProMonthOffer } from '@/components/home/ProMonthOffer'
import { PhoneDemo } from '@/components/phone-demo/PhoneDemo'
import { AppDemo } from '@/components/app-demo/AppDemo'
import { InvoiceProof } from '@/components/home/InvoiceProof'
import { IntlScope } from '@/components/i18n/IntlScope'
import { PUBLIC_NAMESPACES } from '@/i18n/scopes'
import { FEATURES, PRICES } from '@/lib/pricing'
import { ORGANIZATION_ID, SITE_URL, SOFTWARE_ID, planOffers } from '@/lib/seo/product'
import { FAKTUROID_PRICING, IDOKLAD_PRICING } from '@/lib/blog/sources'
import { FK, FK_LAYOUT, FK_RADIUS, FK_TYPE } from '@/lib/design/tokens'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'home' })
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: alternates(locale, '/'),
    openGraph: { title: t('ogTitle'), description: t('metaDescription'), url: localizedPath(locale, '/'), siteName: 'Fakturo', type: 'website', images: [OG_IMAGE] },
  }
}

// Stránka je statická a jednou za den se přegeneruje (kvůli roku v patičce).
export const revalidate = 86400
// Jen jazyky z generateStaticParams v layoutu. Boti na /wp-login.php apod. (middleware cesty s tečkou
// přeskakuje) by jinak spustili render s neplatným jazykem a next-intl by sáhl na hlavičky → 500.
export const dynamicParams = false

// Barvy z jednotné sady vzhledu (src/lib/design/tokens.ts), stejné jako v generátoru a ceníku.
// Vzhled stojí na typografii, linkách a skutečném produktu: žádné rozmazané barevné skvrny,
// sklo, záře ani mřížky stejných karet s ikonami.
const C = {
  bg: FK.surface, bgSoft: FK.sunken, bgDark: FK.ink,
  fg: FK.ink, fg2: FK.ink2, body: FK.body,
  muted: FK.muted, muted2: FK.subtle,
  border: FK.line, borderStrong: FK.lineStrong,
  // Text a tlačítka v brand zelené musí mít na bílé kontrast aspoň 4,5:1 (#16a34a měl jen 3,3:1).
  primary: FK.accent, primaryDark: FK.accentStrong, primarySoft: FK.accentSoft, primaryTint: FK.accentTint,
}
const disp: React.CSSProperties = { ...FK_TYPE.display }
const h2Style: React.CSSProperties = { ...FK_TYPE.h2, fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)', margin: 0 }
// Rytmus mezer: sekce mají stejný odstup shora i zdola (na mobilu 56 px, na desktopu až 96 px).
const SECTION_Y = 'clamp(56px, 8vw, 96px)'
const section: React.CSSProperties = { paddingTop: SECTION_Y, paddingBottom: SECTION_Y }
const cont: React.CSSProperties = { maxWidth: FK_LAYOUT.maxWidth, margin: '0 auto', paddingLeft: FK_LAYOUT.gutter, paddingRight: FK_LAYOUT.gutter }
const pageStyle: React.CSSProperties = {
  background: FK.canvas, color: C.fg,
  fontFamily: FK_TYPE.font,
  width: '100%', minHeight: '100%', WebkitFontSmoothing: 'antialiased',
  position: 'relative',
}

type Item = { title: string; text: string }

// Ukázkové částky v měně země daného jazyka (Kč, $, €…), aby příklad působil místně.
function useDemoMoney() {
  const country = localeCountry(useLocale() as Locale)
  return (czk: number) => formatMoney(demoAmount(czk, country.currency), country.currency, country.formatLocale)
}

// Barvy, najetí a stisk tlačítek řeší třídy .fk-btn-primary / .fk-btn-secondary v globals.css.
const heroPrimaryStyle: React.CSSProperties = { padding: '14px 22px', borderRadius: FK_RADIUS.control, fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }
const heroSecondaryStyle: React.CSSProperties = { padding: '14px 20px', borderRadius: FK_RADIUS.control, fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }
const ctaPrimaryStyle: React.CSSProperties = { ...heroPrimaryStyle }

// Hlavička sekce: nadpis vlevo, vysvětlení vpravo (na mobilu pod sebou). Nahoře tenká linka místo „kickeru“.
function SectionHead({ title, text, id }: { title: React.ReactNode; text?: React.ReactNode; id?: string }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-4 md:gap-16" style={{ borderTop: `1px solid ${C.fg}`, paddingTop: 24, marginBottom: 'clamp(32px, 4vw, 48px)', alignItems: 'start' }}>
      <h2 id={id} style={h2Style}>{title}</h2>
      {text && <p style={{ fontSize: 17, lineHeight: 1.6, color: C.body, margin: 0, paddingTop: 6, maxWidth: FK_LAYOUT.measure }}>{text}</p>}
    </div>
  )
}

function Hero() {
  const t = useTranslations('home')
  return (
    <section style={{ ...cont, paddingTop: 'clamp(40px, 9vw, 104px)', paddingBottom: SECTION_Y }}>
      {/* Na desktopu je faktura vlevo a text s tlačítky vpravo: plovoucí promo karta vlevo dole by jinak
          zakrývala hlavní tlačítko (na mobilu je promo v toku stránky a pořadí je text → promo → faktura). */}
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-10 lg:gap-16" style={{ alignItems: 'center' }}>
        <div className="md:order-2">
          <h1 style={{ ...disp, fontSize: 'clamp(2.5rem, 4.3vw, 3.4rem)', margin: '0 0 20px', textWrap: 'balance' }}>
            {t('heroTitleA')}<br />{t('heroTitleAccent')}{t('heroTitleB')}
          </h1>
          <p style={{ fontSize: 'clamp(1.0625rem, 1.5vw, 1.1875rem)', lineHeight: 1.55, color: C.body, margin: '0 0 32px', maxWidth: '30em' }}>
            {t('heroText')}
          </p>
          {/* Pod tlačítky už nic: žádný řádek odrážek s tečkami. Zrušení a export dat říká závěrečná výzva. */}
          <div className="flex flex-col min-[420px]:flex-row" style={{ gap: 10 }}>
            <HeroAuthLinks primaryStyle={heroPrimaryStyle} secondaryStyle={heroSecondaryStyle} generatorLabel={t('heroCta')} accountLabel={t('heroSecondary')} dashboardLabel={t('toDashboard')} />
          </div>
        </div>
        {/* Na mobilu je faktura až pod promo kartou (promo musí zůstat hned pod hlavní výzvou, PR #20). */}
        <div className="hidden md:block md:order-1"><InvoiceProof /></div>
      </div>
    </section>
  )
}

function FeatureRow({ tag, title, text, reverse, children }: { tag:string; title:string; text:string; reverse?:boolean; children:React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[5fr_6fr] gap-8 md:gap-16" style={{ alignItems: 'center', padding: '48px 0', borderTop: `1px solid ${C.border}` }}>
      <div className={reverse ? 'md:order-2' : undefined}>
        <div style={{ fontSize: 13, color: C.muted, fontWeight: 500, marginBottom: 12 }}>{tag}</div>
        <h3 style={{ ...FK_TYPE.h2, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)', margin: '0 0 14px' }}>{title}</h3>
        <p style={{ fontSize: 17, lineHeight: 1.6, color: C.body, margin: 0, maxWidth: 460 }}>{text}</p>
      </div>
      <div aria-hidden data-nosnippet="" className={reverse ? 'md:order-1' : undefined}>{children}</div>
    </div>
  )
}

const mockBox: React.CSSProperties = { background: C.bg, borderRadius: FK_RADIUS.doc, border: `1px solid ${C.borderStrong}`, padding: 'clamp(16px, 4vw, 24px)' }
const numStyle: React.CSSProperties = { fontVariantNumeric: 'tabular-nums' }

// Formulář odběratele: IČO → údaje z ARES (jen česky, ARES je český rejstřík), pod tím položka.
// Hotová faktura je už v úvodu stránky, tady se ukazuje, jak k ní člověk dojde.
function ClientFormMock() {
  const t = useTranslations('phoneDemo')
  const d = useTranslations('demo')
  const money = useDemoMoney()
  const cs = useLocale() === 'cs'
  const field = (labelText: string, value: string, filled?: boolean) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>{labelText}</div>
      <div style={{ fontSize: 13, padding: '8px 10px', border: `1px solid ${C.borderStrong}`, borderRadius: 6, background: filled ? C.primaryTint : C.bg, color: C.fg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...numStyle }}>{value}</div>
    </div>
  )
  return (
    <div style={mockBox}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, paddingBottom: 12, marginBottom: 14, borderBottom: `1px solid ${C.fg}` }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{t('customer')}</span>
        <span style={{ fontSize: 12, color: C.muted }}>{t('pickClient')}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: cs ? 'minmax(0,1fr) auto' : 'minmax(0,1fr)', gap: 8, alignItems: 'end', marginBottom: 12 }}>
        {field(t('companyId'), '87654321')}
        {cs && (
          <span style={{ fontSize: 12, fontWeight: 600, color: C.primaryDark, padding: '9px 10px', border: `1px solid ${C.primary}`, borderRadius: 6, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Check size={12} strokeWidth={2.75} aria-hidden />{t('lookup')}
          </span>
        )}
      </div>
      <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
        {field(t('name'), d('customerName'), true)}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,3fr) minmax(0,2fr)', gap: 8 }}>
          {field(t('address'), `${t('customerAddress')}, ${t('customerCity')}`, true)}
          {field(t('vatId'), t('customerVatId'), true)}
        </div>
      </div>
      <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>{t('items')}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>
        <span style={{ color: C.fg2, minWidth: 0 }}>{t('itemValue')}<span style={{ color: C.muted, marginLeft: 10 }}>1 {t('unitValue')}</span></span>
        <span style={{ fontWeight: 600, ...numStyle }}>{money(24850)}</span>
      </div>
    </div>
  )
}

function BankMock() {
  const t = useTranslations('demo')
  const money = useDemoMoney()
  const txs = [
    { from: t('customerName'), amount: 24850, vs: '2026042', match: '2026/042' },
    { from: t('payer2'), amount: 18200, vs: '2026041', match: '2026/041' },
    { from: t('payer3'), amount: 12000, vs: '2026040', match: '2026/040' },
    { from: t('payer4'), amount: -849, vs: '—', match: null },
  ]
  return (
    <div style={mockBox}>
      <div style={{ fontSize: 12, color: C.muted, fontWeight: 500, paddingBottom: 12, borderBottom: `1px solid ${C.fg}` }}>{t('bankUploaded')}</div>
      <div>
        {txs.map((tx, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < txs.length - 1 ? `1px solid ${C.border}` : 'none' }}>
            <div style={{ minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{tx.from}</div><div style={{ fontSize: 11, color: C.muted, ...numStyle }}>{t('reference', { ref: tx.vs })}</div></div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: tx.amount > 0 ? C.primaryDark : C.fg2, ...numStyle }}>{tx.amount > 0 ? '+' : '−'}{money(Math.abs(tx.amount))}</div>
              {tx.match ? <div style={{ fontSize: 11, color: C.primaryDark, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}><Check size={11} strokeWidth={2.75} aria-hidden />{t('matched', { number: tx.match })}</div> : <div style={{ fontSize: 11, color: C.muted }}>—</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AutoMock() {
  const t = useTranslations('demo')
  const money = useDemoMoney()
  const dates = t.raw('dates') as string[]
  const rows = [
    { date: dates[0], num: '2026/042', paid: true },
    { date: dates[1], num: '2026/032', paid: true },
    { date: dates[2], num: '2026/021', paid: true },
    { date: dates[3], num: '—', paid: false },
  ]
  return (
    <div style={mockBox}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, paddingBottom: 12, borderBottom: `1px solid ${C.fg}` }}>
        <div><div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{t('retainer')}</div><div style={{ fontSize: 12, color: C.muted }}>{t('retainerTerms', { amount: money(20000) })}</div></div>
        <span style={{ fontSize: 12, fontWeight: 600, color: C.primaryDark, whiteSpace: 'nowrap' }}>{t('active')}</span>
      </div>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto', alignItems: 'center', gap: 16, padding: '10px 0', borderBottom: i < 3 ? `1px solid ${C.border}` : 'none', color: row.paid ? C.fg : C.muted }}>
          <span style={{ fontSize: 12, color: C.muted, ...numStyle }}>{row.date}</span>
          <span style={{ fontSize: 12, fontWeight: 600, ...numStyle }}>{row.num}</span>
          <span style={{ fontSize: 12, fontWeight: 500, textAlign: 'right', minWidth: 80, color: row.paid ? C.primaryDark : C.muted }}>{row.paid ? t('paid') : t('scheduled')}</span>
        </div>
      ))}
    </div>
  )
}

function Features() {
  const t = useTranslations('home')
  return (
    <section id="funkce" style={{ ...cont, paddingTop: SECTION_Y, paddingBottom: 24, scrollMarginTop: 80 }}>
      <SectionHead title={t('featuresTitle')} text={t('featuresText')} />
      <FeatureRow tag={t('rowSpeedTag')} title={t('rowSpeedTitle')} text={t('rowSpeedText')} reverse><ClientFormMock /></FeatureRow>
      <FeatureRow tag={t('rowBankTag')} title={t('rowBankTitle')} text={t('rowBankText')}><BankMock /></FeatureRow>
      <FeatureRow tag={t('rowAutoTag')} title={t('rowAutoTitle')} text={t('rowAutoText')} reverse><AutoMock /></FeatureRow>
    </section>
  )
}

// Dřív mřížka šesti stejných karet; teď přehled jako technický list: název vlevo, popis vpravo, mezi řádky linka.
function FeatureGrid() {
  const t = useTranslations('home')
  return (
    <section style={{ ...cont, paddingTop: 8, paddingBottom: SECTION_Y }}>
      <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-16">
        {(t.raw('grid') as Item[]).map(f => (
          <div key={f.title} className="grid grid-cols-1 min-[480px]:grid-cols-[10rem_minmax(0,1fr)] gap-1 min-[480px]:gap-6" style={{ padding: '18px 0', borderTop: `1px solid ${C.border}` }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0, color: C.fg }}>{f.title}</h3>
            <p style={{ fontSize: 15, color: C.body, margin: 0, lineHeight: 1.55 }}>{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function FAQ() {
  const t = useTranslations('home')
  const locale = useLocale()
  const items = t.raw('faq') as { q: string; a: string }[]
  return (
    <section id="faq" style={{ ...cont, ...section, scrollMarginTop: 80 }}>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] gap-6 md:gap-16" style={{ borderTop: `1px solid ${C.fg}`, paddingTop: 24 }}>
        <h2 style={h2Style}>{t('faqTitle')}</h2>
        <div>
          {items.map(({ q, a }, i) => (
            <details key={i} className="group" style={{ borderBottom: `1px solid ${C.border}`, padding: '18px 0' }}>
              <summary className="[&::-webkit-details-marker]:hidden hover:text-fk-accent-strong transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fk-accent" style={{ fontSize: 16, fontWeight: 600, listStyle: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, cursor: 'pointer' }}>
                {q}<span aria-hidden className="group-open:rotate-45 transition-transform duration-200" style={{ fontSize: 20, color: C.muted, fontWeight: 400, lineHeight: 1 }}>+</span>
              </summary>
              <div style={{ fontSize: 15, color: C.body, marginTop: 10, lineHeight: 1.65, maxWidth: FK_LAYOUT.measure }}>{a}</div>
            </details>
          ))}
          {locale === 'cs' && (
            <p style={{ fontSize: 15, color: C.body, lineHeight: 1.7, margin: '24px 0 0' }}>
              Vyzkoušej <Link href="/generator" style={{ color: C.primaryDark, textDecoration: 'underline', textUnderlineOffset: 3 }}>generátor faktur bez registrace</Link>,
              {' '}prohlédni si <Link href="/funkce" style={{ color: C.primaryDark, textDecoration: 'underline', textUnderlineOffset: 3 }}>funkce online fakturace</Link>
              {' '}nebo <Link href="/cenik" style={{ color: C.primaryDark, textDecoration: 'underline', textUnderlineOffset: 3 }}>porovnej tarify Fakturo</Link>.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

function FeatureShowcaseSection() {
  const t = useTranslations('home')
  return (
    <section style={{ ...cont, ...section }}>
      <SectionHead title={t('showcaseTitle')} text={t('showcaseText')} />
      <AppDemo />
    </section>
  )
}

// Srovnání s Fakturoidem a iDokladem dává smysl jen na českém trhu — jinde se nezobrazuje.
function Comparison() {
  const t = useTranslations('compare')
  const rows = t.raw('rows') as { label: string; fakturo: string; fakturoid: string; idoklad: string }[]
  return (
    <section id="srovnani" style={{ ...cont, ...section, scrollMarginTop: 80 }}>
      <SectionHead title={t('title')} text={t('text')} />
      <div role="region" aria-labelledby="comparison-caption" tabIndex={0} className="overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left text-sm" style={{ color: C.fg2 }}>
          <caption id="comparison-caption" className="pb-3 text-left font-semibold" style={{ color: C.fg }}>{t('caption')}</caption>
          <thead style={{ borderBottom: `1px solid ${C.fg}` }}>
            <tr>
              <th scope="col" className="py-3 pr-4 font-medium" style={{ color: C.muted }}>Parametr</th>
              <th scope="col" className="px-4 py-3" style={{ background: C.primaryTint }}><Link className="underline underline-offset-4" style={{ color: C.primaryDark }} href="/cenik">Fakturo</Link></th>
              <th scope="col" className="px-4 py-3"><a className="underline underline-offset-4" href={FAKTUROID_PRICING.url}>Fakturoid</a></th>
              <th scope="col" className="px-4 py-3"><a className="underline underline-offset-4" href={IDOKLAD_PRICING.url}>iDoklad</a></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.label} style={{ borderBottom: `1px solid ${C.border}` }}>
                <th scope="row" className="py-3 pr-4 font-medium" style={{ color: C.fg }}>{row.label}</th>
                <td className="px-4 py-3 font-medium" style={{ background: C.primaryTint, color: C.fg }}>{row.fakturo}</td>
                <td className="px-4 py-3">{row.fakturoid}</td>
                <td className="px-4 py-3">{row.idoklad}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 14 }}>
        <p style={{ fontSize: 13, color: C.muted, margin: 0 }}>{t('note')}</p>
        <Link href="/blog/faktura-online-zdarma-srovnani-2026" style={{ color: C.primaryDark, fontSize: 15, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 4 }}>{t('details')} <span aria-hidden className="fk-arrow">→</span></Link>
      </div>
    </section>
  )
}

function UseCases() {
  const t = useTranslations('home')
  const nav = useTranslations('nav')
  return (
    <section style={{ ...cont, ...section }}>
      <SectionHead title={t('useCasesTitle')} text={t('useCasesText')} />
      <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-16">
        {(t.raw('useCases') as Item[]).map(g => (
          <div key={g.title} style={{ padding: '20px 0', borderTop: `1px solid ${C.border}` }}>
            <h3 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 6px' }}>{g.title}</h3>
            <p style={{ fontSize: 15, color: C.body, lineHeight: 1.6, margin: 0, maxWidth: FK_LAYOUT.measure }}>{g.text}</p>
          </div>
        ))}
      </div>
      <div style={{ borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, padding: '20px 0', display: 'flex', alignItems: 'baseline', gap: '8px 24px', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 6px' }}>{t('accountantTitle')}</h3>
          <p style={{ fontSize: 15, color: C.body, margin: 0, lineHeight: 1.6, maxWidth: FK_LAYOUT.measure }}>{t('accountantText')}</p>
        </div>
        <Link href="/funkce" style={{ color: C.primaryDark, fontSize: 15, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 4, whiteSpace: 'nowrap' }}>
          {nav('features')} <span aria-hidden className="fk-arrow">→</span>
        </Link>
      </div>
    </section>
  )
}

// Kdo za appkou stojí, konkrétně jako tiráž: provozovatel, IČO, kde jsou data. Bez odznaků s ikonami.
function TrustBlock() {
  const t = useTranslations('home')
  const facts = [t('trustEu'), t('trustEncrypted'), t('trustGdpr')]
  return (
    <section style={{ ...cont, paddingTop: 0, paddingBottom: SECTION_Y }}>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-8 md:gap-16" style={{ background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: FK_RADIUS.doc, padding: 'clamp(20px, 4vw, 40px)' }}>
        <div>
          <p style={{ fontSize: 'clamp(1.15rem, 2vw, 1.4rem)', lineHeight: 1.45, color: C.fg, fontWeight: 600, margin: '0 0 12px', letterSpacing: '-0.01em' }}>{t('trustA')}</p>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: C.body, margin: '0 0 20px' }}>{t('trustB')}</p>
          <p style={{ fontSize: 15, color: C.primaryDark, margin: 0, fontWeight: 500, display: 'flex', flexWrap: 'wrap', gap: '8px 24px' }}>
            <Link href="/o-nas" className="fk-link">{t('trustDetails')}</Link>
            <Link href="/kontakt" className="fk-link">{t('trustContact')}</Link>
          </p>
        </div>
        <div>
          <ul style={{ listStyle: 'none', margin: '0 0 16px', padding: 0 }}>
            {facts.map((f, i) => (
              <li key={f} style={{ fontSize: 15, fontWeight: 500, color: C.fg2, padding: '10px 0', borderTop: i ? `1px solid ${C.borderStrong}` : 'none' }}>{f}</li>
            ))}
          </ul>
          <p style={{ fontSize: 14, color: C.body, margin: 0, lineHeight: 1.6 }}>
            {t.rich('trustImport', { strong: chunks => <strong style={{ color: C.fg }}>{chunks}</strong> })}
          </p>
        </div>
      </div>
    </section>
  )
}

function CTA() {
  const t = useTranslations('home')
  return (
    <section style={{ ...cont, paddingTop: 24, paddingBottom: 'clamp(72px, 10vw, 120px)' }}>
      <div className="grid grid-cols-1 md:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] gap-6 md:gap-16" style={{ borderTop: `1px solid ${C.fg}`, paddingTop: 32, alignItems: 'end' }}>
        <div>
          <h2 style={{ ...disp, fontSize: 'clamp(2rem, 4.5vw, 3.25rem)', margin: '0 0 14px' }}>{t('ctaTitle')}</h2>
          <p style={{ fontSize: 17, color: C.body, margin: 0, maxWidth: FK_LAYOUT.measure, lineHeight: 1.6 }}>{t('ctaText')}</p>
        </div>
        <div className="md:justify-self-end">
          <AuthLink style={ctaPrimaryStyle} signedOutLabel={t('ctaButton')} signedInLabel={t('toDashboard')} />
        </div>
      </div>
    </section>
  )
}

// Strukturovaná data pro vyhledávače — ceny a funkce z lib/pricing, texty v jazyce stránky.
function jsonLd(locale: Locale, t: (key: string) => string, faq: { q: string; a: string }[]) {
  const country = localeCountry(locale)
  const pageUrl = `${SITE_URL}${localizedPath(locale, '/')}`
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: 'Fakturo',
      url: SITE_URL,
      logo: 'https://fakturo.online/icons/icon-512.png',
      email: 'support@fakturo.online',
      // Oficiální profily — Google podle nich pozná, že „Fakturo“ je samostatná značka
      sameAs: ['https://www.tiktok.com/@fakturo.online'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: 'support@fakturo.online', availableLanguage: ['cs', 'en'] },
    },
    // alternateName pomáhá Googlu s názvem webu ve výsledcích (jinak plete „Fakturo“ s podobnými značkami)
    { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Fakturo', alternateName: 'fakturo.online', url: `${SITE_URL}/`, inLanguage: country.formatLocale, publisher: { '@id': ORGANIZATION_ID } },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      '@id': SOFTWARE_ID,
      name: 'Fakturo',
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: t('ldSubCategory'),
      operatingSystem: 'Web browser',
      url: pageUrl,
      inLanguage: country.formatLocale,
      image: 'https://fakturo.online/opengraph-image.png',
      screenshot: 'https://fakturo.online/screenshots/dashboard.png',
      description: t('ldDescription'),
      ...(locale === 'cs' && { featureList: FEATURES.map(f => f.free ?? f.text) }),
      provider: { '@id': ORGANIZATION_ID },
      // Předplatné se platí v Kč bez ohledu na jazyk stránky.
      offers: planOffers(locale),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ]
}

export default async function HomePage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  const t = await getTranslations('home')
  const faq = t.raw('faq') as { q: string; a: string }[]
  // Předplatné se platí v Kč (viz PricingSection), ceny bere text přímo z lib/pricing.
  const czk = (n: number) => formatMoney(n, 'CZK', localeCountry(locale).formatLocale)
  return (
    <IntlScope namespaces={PUBLIC_NAMESPACES}>
    <div style={pageStyle}>
      {jsonLd(locale, key => t(key as 'ldDescription'), faq).map((ld, i) => (
        <JsonLd key={i} data={ld} />
      ))}
      <SiteNav />
      <main>
      <Hero />
      {locale === 'cs' && <ProMonthOffer />}
      <section className="md:hidden" style={{ ...cont, paddingBottom: 0 }}><InvoiceProof compact /></section>
      <FeatureShowcaseSection />
      <section style={{ ...cont, ...section, overflowX: 'clip' }}>
        <SectionHead
          title={t('howTitle')}
          text={<>{t('howText')}{' '}<Link href="/generator" style={{ color: C.primaryDark, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 4, whiteSpace: 'nowrap' }}>{t('heroCta')} <span aria-hidden className="fk-arrow">→</span></Link></>}
        />
        <PhoneDemo />
      </section>
      <Features />
      <FeatureGrid />
      <UseCases />
      {locale === 'cs' && <Comparison />}
      <TrustBlock />
      <section id="cenik" style={{ paddingTop: SECTION_Y, scrollMarginTop: 80 }}>
        <div style={cont}>
          <SectionHead title={t('pricingTitle')} text={t('pricingText', { start: czk(PRICES.start.monthly), pro: czk(PRICES.pro.monthly) })} />
        </div>
        <PricingSection anchorId={null} />
      </section>
      <FAQ />
      {locale === 'cs' && <HomeGuidesCs />}
      {locale === 'en' && <HomeGuidesEn />}
      <ProductLinks locale={locale} />
      <CTA />
      </main>
      <PublicFooter />
    </div>
    </IntlScope>
  )
}
