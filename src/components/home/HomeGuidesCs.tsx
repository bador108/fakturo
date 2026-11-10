import Link from 'next/link'
import { LinkIndex } from '@/components/seo/LinkIndex'
import { FK } from '@/lib/design/tokens'

// Praktické vstupy podle toho, zda návštěvník potřebuje šablonu, vysvětlení
// režimu DPH nebo rovnou formulář. Návody k českým předpisům jsou jen česky.
const GUIDES = [
  { href: '/blog/vzor-faktury', title: 'Vzory faktur ke stažení', text: 'Vyber si šablonu pro plátce, neplátce nebo zálohu. PDF, Word a Excel zdarma.' },
  { href: '/blog/faktura-neplatce-dph', title: 'Faktura pro neplátce DPH', text: 'Vzor běžné tuzemské faktury, potřebné údaje a vystavení PDF bez registrace.' },
  { href: '/blog/faktura-bez-dph', title: 'Kdy vystavit fakturu bez DPH', text: 'Rozlišení neplátce, přenesené daňové povinnosti a dalších režimů bez české DPH.' },
  { href: '/generator', title: 'Generátor faktur online zdarma', text: 'Jednorázová faktura bez registrace, PDF a QR platba s vyplněným IBANem.' },
  { href: '/blog/upominka-nezaplacena-faktura', title: 'Upomínka nezaplacené faktury', text: 'Tři vzory ke zkopírování: první upomínka, druhá upomínka a podklad výzvy.' },
  { href: '/blog/zalohova-faktura-nebo-danovy-doklad', title: 'Zálohová faktura: vzor a postup', text: 'Vzor ke stažení, online generátor a rozdíl oproti daňovému dokladu.' },
  { href: '/blog/co-je-faktura', title: 'Co je faktura', text: 'Druhy faktur, kdo je vystavuje a co na nich musí být.' },
  { href: '/blog/jak-vystavit-fakturu', title: 'Jak vystavit fakturu jako OSVČ', text: 'Postup krok za krokem od čísla faktury po splatnost.' },
  { href: '/blog/nalezitosti-faktury', title: 'Náležitosti faktury', text: 'Povinné údaje na faktuře plátce i neplátce DPH.' },
  { href: '/kalkulacka-dph', title: 'Kalkulačka DPH', text: 'Cena s DPH a bez DPH pro sazby 21 % a 12 %.' },
]

// Stejný rejstřík odkazů jako ProductLinks (LinkIndex): seznam s linkami místo mřížky karet.
export function HomeGuidesCs() {
  return (
    <LinkIndex
      id="pruvodci"
      title="Generátor, návody a vzory faktur"
      text="Stáhni si šablonu, ověř údaje pro svůj režim DPH nebo rovnou vyplň fakturu online."
      more={<Link href="/blog" style={{ fontSize: 15, fontWeight: 600, color: FK.accentStrong, textDecoration: 'underline', textUnderlineOffset: 4 }}>Všechny návody <span aria-hidden className="fk-arrow">→</span></Link>}
      links={GUIDES}
    />
  )
}
