import Link from 'next/link'

// English guide under the generator — the form alone is thin for search engines,
// so we add FAQ schema plus internal links to pricing, free invoice and features.
export const GENERATOR_GUIDE_FAQ: [string, string][] = [
  ['Is the invoice generator really free?', 'Yes. Fill in an invoice and download the PDF with no sign-up and no fee. When you want to save invoices, email them and track payments, create an account — the Free plan lets you issue unlimited invoices for up to 5 clients.'],
  ['Do you store the details I type into the generator?', 'Draft details stay temporarily in this browser for 24 hours so you do not lose them on refresh. You can clear them anytime with the button in the form. Data is sent only to create the PDF; the invoice is saved to an account after you sign in, review and confirm.'],
  ['Can I create an invoice without VAT?', 'Yes. Turn off the VAT payer option. The invoice then shows no VAT breakdown and notes that the supplier is not VAT-registered, where that applies.'],
  ['What can I fill in on the invoice?', 'Supplier and customer details, document number, dates, line items and payment details. In VAT mode you also fill in a tax ID and the tax point date. Totals and VAT are calculated from the rates you enter.'],
  ['How does the payment QR code work?', 'When you enter an IBAN, the invoice gets a QR code with the account, amount and variable symbol. Your client scans it in their banking app and does not retype the details.'],
  ['Should I create an account or stay on the free generator?', 'Use the generator for a one-off PDF. Create a free account when you want saved clients, payment matching and recurring invoices. Compare plans on the pricing page.'],
]

const h2 = 'text-xl font-semibold text-slate-900 tracking-tight'
const p = 'text-[15px] leading-7 text-slate-600'
const a = 'text-brand underline underline-offset-2'

// FAQ se vykresluje jednou, sloučené s FAQ stránky; strukturovaná data FAQ vydává jen ProductLanding.
export function GeneratorGuideEn({ faq }: { faq: [string, string][] }) {
  return (
    <section className="max-w-5xl mx-auto px-4 pb-20 pt-4">
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 md:p-10 grid gap-10 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className={h2}>Free online invoice generator, no sign-up</h2>
          <p className={p}>
            With Fakturo you create a standard or deposit invoice and download a PDF free, without creating an account.
            When you want saved clients and payment tracking, a free account covers unlimited invoices for up to 5 clients.
            Compare plans on the <Link className={a} href="/en/cenik">Fakturo pricing page</Link>.
          </p>
          <h2 className={`${h2} pt-4`}>How to create an invoice online</h2>
          <ol className={`${p} list-decimal pl-5 space-y-2`}>
            <li>Fill in supplier and customer details. Check every field before you download the PDF.</li>
            <li>Leave VAT mode on if you charge VAT, or turn it off if you do not.</li>
            <li>Add line items with quantity and price — totals calculate themselves.</li>
            <li>Check the invoice number, due date, amount and payment details, then download the PDF and send it to your client.</li>
          </ol>
          <h2 className={`${h2} pt-4`}>One invoice free, or an account for more</h2>
          <p className={p}>
            Need a single PDF today? Stay on this generator. Planning to invoice the same clients again?
            See <Link className={a} href="/en/faktura-online-zdarma">free online invoicing</Link> and what you get without paying.
          </p>
          <h2 className={`${h2} pt-4`}>What else Fakturo can do</h2>
          <p className={p}>
            Beyond a one-off PDF, the account adds saved clients, bank statement matching, recurring invoices and reminders.
            Browse the <Link className={a} href="/en/funkce">features overview</Link> or start from the
            {' '}<Link className={a} href="/en/cenik">pricing plans</Link>.
          </p>
          <h2 className={`${h2} pt-4`}>Deposit invoices and VAT notes</h2>
          <p className={p}>
            Choose the document type at the top of the form for a deposit invoice.
            VAT rates and reverse-charge notes follow the settings you pick before you download the PDF.
          </p>
        </div>
        <div>
          <h2 className={h2}>Frequently asked questions</h2>
          <div className="mt-2 divide-y divide-slate-100">
            {faq.map(([q, ans]) => (
              <div key={q} className="py-4">
                <h3 className="text-[15px] font-semibold text-slate-900">{q}</h3>
                <p className={`${p} mt-1`}>{ans}</p>
              </div>
            ))}
          </div>
          <p className={`${p} pt-2`}>
            Want clients and invoices saved? <Link className={a} href="/en/sign-up">Create a free account</Link> and move a draft from the generator after you review it.
          </p>
          <p className={`${p} pt-2`}>
            Prefer a walkthrough first? Read <Link className={a} href="/blog/jak-vystavit-fakturu">how to create an invoice online</Link>
            {' '}or explore <Link className={a} href="/en">online invoicing with payment tracking</Link>.
          </p>
        </div>
      </div>
    </section>
  )
}
