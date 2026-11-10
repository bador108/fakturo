import Link from 'next/link'

// English homepage entry points — Czech blog guides stay CS-only, so EN links product pages.
const GUIDES = [
  { href: '/en/generator', title: 'Free invoice generator', text: 'Create one invoice as a PDF without signing up, with totals and a payment QR code.' },
  { href: '/en/faktura-online-zdarma', title: 'Free online invoicing', text: 'What you get on the Free plan: unlimited invoices for up to 5 clients.' },
  { href: '/en/faktury-online', title: 'Online invoices and payments', text: 'Save clients, track what is paid and match bank statement payments.' },
  { href: '/en/vystavit-fakturu-online', title: 'How to create an invoice online', text: 'A short walkthrough from your details to a finished PDF.' },
  { href: '/en/funkce', title: 'Features overview', text: 'Invoicing, payment matching, recurring invoices and reminders in one place.' },
  { href: '/en/cenik', title: 'Pricing plans', text: 'Compare Free, Start and Pro. Cancel a paid plan anytime.' },
  { href: '/en/pravidelne-fakturace', title: 'Recurring invoices', text: 'Issue retainers and subscriptions on a schedule without retyping them.' },
  { href: '/en/kontakt', title: 'Contact', text: 'Questions about plans or the product? Write to support@fakturo.online.' },
]

const C = { fg: '#0c0c0e', muted: '#6b7280', border: '#ececef', primary: '#15803d' }

export function HomeGuidesEn() {
  return (
    <section aria-labelledby="guides" style={{ maxWidth: 1180, margin: '0 auto', padding: '16px 32px 88px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 16, marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 12 }}>Guides</div>
          <h2 id="guides" style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', fontWeight: 600, letterSpacing: -1.5, lineHeight: 1.1, margin: 0 }}>
            Generator, features and pricing
          </h2>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '14px 0 0', maxWidth: 640 }}>
            Start with a free PDF, compare plans, or see how recurring invoices and payment tracking work.
          </p>
        </div>
        <Link href="/en/funkce" style={{ fontSize: 15, fontWeight: 600, color: C.primary, textDecoration: 'none' }}>
          All features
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
