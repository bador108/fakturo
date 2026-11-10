import Link from 'next/link'
import { LinkIndex } from '@/components/seo/LinkIndex'
import { FK } from '@/lib/design/tokens'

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

// Same link index as ProductLinks (LinkIndex): a ruled list instead of a grid of cards.
export function HomeGuidesEn() {
  return (
    <LinkIndex
      id="guides"
      title="Generator, features and pricing"
      text="Start with a free PDF, compare plans, or see how recurring invoices and payment tracking work."
      more={<Link href="/en/funkce" style={{ fontSize: 15, fontWeight: 600, color: FK.accentStrong, textDecoration: 'underline', textUnderlineOffset: 4 }}>All features <span aria-hidden className="fk-arrow">→</span></Link>}
      links={GUIDES}
    />
  )
}
