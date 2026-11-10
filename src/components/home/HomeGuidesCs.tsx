import Link from 'next/link'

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

const C = { fg: '#0c0c0e', muted: '#6b7280', border: '#ececef', primary: '#15803d' }

export function HomeGuidesCs() {
  return (
    <section aria-labelledby="pruvodci" style={{ maxWidth: 1180, margin: '0 auto', padding: '16px 32px 88px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 16, marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 }}>Průvodci</div>
          <h2 id="pruvodci" style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 600, letterSpacing: -1.5, lineHeight: 1.1, margin: 0 }}>
            Generátor, návody a vzory faktur
          </h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '14px 0 0', maxWidth: 640 }}>
            Stáhni si šablonu, ověř údaje pro svůj režim DPH nebo rovnou vyplň fakturu online.
          </p>
        </div>
        <Link href="/blog" style={{ fontSize: 15, fontWeight: 600, color: C.primary, textDecoration: 'none' }}>
          Všechny návody
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {GUIDES.map(g => (
          <Link
            key={g.href}
            href={g.href}
            className="transition-transform duration-200 ease-out hover:-translate-y-0.5"
            style={{ display: 'block', padding: '20px 22px', borderRadius: 14, background: '#ffffff', border: `1px solid ${C.border}`, textDecoration: 'none', color: C.fg }}
          >
            <h3 style={{ fontSize: 17, fontWeight: 600, margin: '0 0 4px' }}>{g.title}</h3>
            <div style={{ fontSize: 14, lineHeight: 1.55, color: C.muted }}>{g.text}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}
