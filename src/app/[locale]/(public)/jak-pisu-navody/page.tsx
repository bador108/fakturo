import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { JsonLd, breadcrumbs } from '@/components/seo/JsonLd'
import { OG_IMAGE } from '@/i18n/seo'
import { OPERATOR_NAME } from '@/lib/seo/product'

const URL = 'https://fakturo.online/jak-pisu-navody'
const TITLE = 'Jak píšeme návody – Fakturo'
const DESCRIPTION =
  'Redakční zásady blogu Fakturo: kdo texty píše, z jakých zdrojů vycházíme, jak označujeme datum porovnání a kdy článek aktualizujeme.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, type: 'website', locale: 'cs_CZ', siteName: 'Fakturo', images: [OG_IMAGE] },
}

const C = { fg: '#0c0c0e', fg2: '#1f1f23', muted: '#6b7280', border: '#ececef', primary: '#15803d' }
const h2 = { fontSize: 28, fontWeight: 600, letterSpacing: -1, lineHeight: 1.2, color: C.fg, margin: '48px 0 16px' } as const
const p = { fontSize: 17, lineHeight: 1.75, color: C.fg2, margin: '0 0 20px' } as const
const a = { color: C.primary, textDecoration: 'underline', textUnderlineOffset: 3 } as const

export default async function EditorialPage({ params: paramsPromise }: { params: Promise<{ locale: string }> }) {
  const { locale } = await paramsPromise
  if (locale !== 'cs') notFound()
  setRequestLocale('cs')

  return (
    <div style={{ background: '#fff', color: C.fg }}>
      <JsonLd data={breadcrumbs([{ name: 'Jak píšeme návody', path: '/jak-pisu-navody' }])} />
      <article style={{ maxWidth: 760, margin: '0 auto', padding: '72px 24px 112px' }}>
        <h1 style={{ fontWeight: 600, fontSize: 'clamp(2.1rem, 4.6vw, 3.4rem)', lineHeight: 1.05, letterSpacing: -2, margin: '0 0 20px' }}>
          Jak píšeme návody
        </h1>
        <p style={{ fontSize: 19, lineHeight: 1.6, color: C.muted, margin: '0 0 32px' }}>
          Krátký přehled toho, jak na blogu Fakturo vznikají články o fakturaci a DPH. Nejde o slib odborné certifikace.
        </p>

        <h2 style={h2}>Kdo texty píše</h2>
        <p style={p}>
          Na článcích je jako autor uveden provozovatel webu, {OPERATOR_NAME}. Podrobnější představení, praxi a fotografii doplníme,
          až je autor potvrdí — v boxu pod článkem proto zatím zůstávají pole <strong>[jméno autora]</strong>, <strong>[krátké představení]</strong> a <strong>[fotka]</strong>.
          Víc o provozu je na stránce <Link href="/o-nas" style={a}>O nás</Link>.
        </p>

        <h2 style={h2}>Z jakých zdrojů vycházíme</h2>
        <p style={p}>
          U právních a daňových témat odkazujeme na znění předpisů a na oficiální stránky (například e-sbírku, Finanční správu nebo ČNB).
          Datum u zdroje označuje den, kdy jsme uvedené údaje se zdrojem porovnali. Není to odborný posudek ani potvrzení, že článek zkontroloval daňový poradce.
        </p>
        <p style={p}>
          Ceny a limity konkurenčních nástrojů opisujeme z jejich veřejných ceníků a uvádíme datum otevření stránky. Údaje v přihlášených účtech konkurence netestujeme,
          pokud to v článku výslovně nepíšeme. Když srovnáváme Fakturo s jinými službami, uvedeme, že Fakturo provozujeme.
        </p>

        <h2 style={h2}>Jak často texty aktualizujeme</h2>
        <p style={p}>
          Datum zveřejnění neměníme. Datum aktualizace doplníme, když se v článku změní věcný údaj — předpis, sazba, ceník nebo postup v aplikaci.
          Články neaktualizujeme podle pevného kalendáře jen proto, aby vypadaly nové.
        </p>

        <h2 style={h2}>Odborná kontrola</h2>
        <p style={p}>
          Pokud článek skutečně zkontroluje účetní nebo daňový poradce a bude možné ho uvést jménem, objeví se u textu jako recenzent.
          Dokud se tak nestane, v článcích recenzenta neuvádíme.
        </p>

        <h2 style={h2}>Co texty nejsou</h2>
        <p style={p}>
          Návody jsou obecný přehled pro OSVČ a malé firmy v Česku. Nenahrazují daňové, účetní ani právní poradenství.
          Ve své situaci si informace ověř u účetní, daňového poradce nebo na webu Finanční správy. Předpisy i ceníky se mění.
        </p>

        <p style={{ ...p, marginTop: 32 }}>
          Chceš se k článku ozvat? Napiš na <Link href="/kontakt" style={a}>kontakt</Link>.
        </p>
      </article>
    </div>
  )
}
