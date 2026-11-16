import Link from 'next/link'

// Praktické vstupy podle toho, zda návštěvník potřebuje šablonu, vysvětlení
// režimu DPH nebo rovnou formulář. Návody k českým předpisům jsou jen česky.
const GUIDES = [
  { href: '/blog/vzor-faktury', title: 'Vzory faktur ke stažení', text: 'Šablony pro plátce, neplátce i zálohu v PDF, Wordu a Excelu.' },
  { href: '/blog/jak-vystavit-fakturu', title: 'Jak vystavit fakturu jako OSVČ', text: 'Kompletní příklad s čísly a postup od čísla faktury po splatnost.' },
  { href: '/blog/nalezitosti-faktury', title: 'Náležitosti faktury', text: 'Povinné údaje na faktuře plátce, neplátce i účetní jednotky.' },
  { href: '/blog/faktura-neplatce-dph', title: 'Faktura pro neplátce DPH', text: 'Vzor, kontrola údajů a vystavení PDF bez registrace.' },
  { href: '/blog/zalohova-faktura-nebo-danovy-doklad', title: 'Zálohová faktura: vzor a postup', text: 'Rozdíl oproti daňovému dokladu, šablony a příklad zálohy 50 %.' },
  { href: '/blog/fakturacni-program-pro-osvc', title: 'Fakturační program pro OSVČ', text: 'Srovnání nástrojů podle veřejných ceníků: limit zdarma, cena, ARES, QR a ISDOC.' },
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
            Šest hlavních průvodců. Další návody najdeš na blogu podle kategorií: základy fakturace, šablony, DPH, platby a další.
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
