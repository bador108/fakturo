import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import QRCode from 'qrcode'
import { FileDown } from 'lucide-react'
import { createServiceClient } from '@/lib/supabase'
import { buildQrPayload, PUBLIC_TOKEN_RE } from '@/lib/invoiceQr'
import { calcTotals, formatCurrency, formatDate, lineAmount } from '@/lib/utils'
import { getInvoiceDocContext } from '@/lib/invoiceDoc'
import { isLocale } from '@/lib/countries'
import { Link } from '@/i18n/navigation'
import { StatusBadge } from '@/components/ui/badge'
import { CopyButton } from '@/components/CopyButton'
import type { Invoice, InvoiceItem, InvoiceStatus } from '@/types'

// Stránka je pro klienta konkrétní faktury, nemá se dostat do vyhledávačů ani prosakovat přes referrer.
export const dynamic = 'force-dynamic'
export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const t = await getTranslations({ locale: isLocale(params.locale) ? params.locale : 'cs', namespace: 'invoiceDoc' })
  return { title: t('pageTitle'), robots: { index: false, follow: false }, referrer: 'no-referrer' }
}

const STATUSES: InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue', 'cancelled']

function Row({ label, value, copy }: { label: string; value: string; copy?: { label: string; copied: string } }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="flex items-center gap-1 text-sm font-medium text-slate-900 text-right">
        {value}
        {copy && <CopyButton value={value} label={copy.label} copiedLabel={copy.copied} />}
      </span>
    </div>
  )
}

function Party({ title, name, lines }: { title: string; name: string; lines: (string | undefined | null)[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">{title}</p>
      <p className="font-semibold text-slate-900">{name}</p>
      {lines.filter(Boolean).map((line, i) => (
        <p key={i} className="text-sm text-slate-500 leading-relaxed">{line}</p>
      ))}
    </div>
  )
}

export default async function PublicInvoicePage({ params: paramsPromise }: { params: Promise<{ token: string; locale: string }> }) {
  const params = await paramsPromise
  if (!PUBLIC_TOKEN_RE.test(params.token)) notFound()

  const db = createServiceClient()
  const { data } = await db
    .from('invoices')
    .select('*, invoice_items(*)')
    .eq('public_token', params.token)
    .single()

  if (!data || data.status === 'draft' || data.import_source) notFound()

  const invoice = data as Invoice & { invoice_items: InvoiceItem[] }
  const items = [...(invoice.invoice_items ?? [])].sort((a, b) => a.position - b.position)
  const { vatBreakdown } = calcTotals(items, invoice.vat_payer, invoice.reverse_charge)
  // U přenesené daňové povinnosti se sazba neuvádí, místo ní sdělení „daň odvede zákazník“ (jako v PDF)
  const showRates = invoice.vat_payer && !invoice.reverse_charge

  // Jazyk dokladu (u faktury), jinak jazyk odkazu — klient vidí totéž co v PDF
  const ctx = await getInvoiceDocContext(invoice, isLocale(params.locale) ? params.locale : 'cs')
  const { t } = ctx
  const money = (n: number) => formatCurrency(n, invoice.currency, ctx.formatLocale)
  const date = (iso: string) => formatDate(iso, ctx.formatLocale)
  const copy = { label: t('copy'), copied: t('copied') }
  const senderIds = ctx.idLabels('sender')
  const clientIds = ctx.idLabels('client')
  const typeLabel = invoice.invoice_type === 'faktura' || invoice.invoice_type === 'opravny'
    ? t(`titlesNonPayer.${invoice.invoice_type}`)
    : t(`titles.${invoice.invoice_type === 'zalohova' || invoice.invoice_type === 'ddpp' ? invoice.invoice_type : 'nabidka'}`)
  const statusLabels = Object.fromEntries(STATUSES.map(s => [s, t(`status.${s}`)])) as Record<InvoiceStatus, string>

  const isOffer = invoice.invoice_type === 'nabidka'
  const needsPayment = !isOffer && invoice.status !== 'paid' && invoice.status !== 'cancelled'
  const qrPayload = needsPayment ? buildQrPayload(invoice) : null
  const qrDataUrl = qrPayload ? await QRCode.toDataURL(qrPayload, { width: 240, margin: 1 }) : null
  const showBankBlock = needsPayment && Boolean(invoice.sender_iban || invoice.sender_bank)

  const senderAddress = [invoice.sender_address, [invoice.sender_zip, invoice.sender_city].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const clientAddress = [invoice.client_address, [invoice.client_zip, invoice.client_city].filter(Boolean).join(' ')].filter(Boolean).join(', ')

  return (
    <main className="min-h-screen bg-slate-50 py-8 md:py-14 px-4">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="flex items-center justify-between gap-4">
          {invoice.sender_logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={invoice.sender_logo_url} alt={invoice.sender_name} className="max-h-10 max-w-[200px] object-contain" />
          ) : (
            <span className="font-semibold text-slate-900">{invoice.sender_name}</span>
          )}
          <a
            href={`/api/pdf/public/${params.token}`}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <FileDown className="h-4 w-4" />
            {t('downloadPdf')}
          </a>
        </header>

        <section className="rounded-2xl border border-slate-100 bg-white p-6 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">{typeLabel} {t('numberPrefix', { number: invoice.invoice_number })}</p>
              <p className="mt-1 text-3xl md:text-4xl font-semibold tracking-tight text-slate-900">
                {money(Number(invoice.total))}
              </p>
            </div>
            <StatusBadge status={invoice.status} dueDate={invoice.due_date} labels={statusLabels} />
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-400">{t('issued')}</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{date(invoice.issue_date)}</dd>
            </div>
            <div>
              <dt className="text-slate-400">{isOffer ? t('validUntil') : t('due')}</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{date(invoice.due_date)}</dd>
            </div>
          </dl>
        </section>

        {showBankBlock && (
          <section className="rounded-2xl border border-slate-100 bg-white p-6 md:p-8 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">{t('howToPay')}</h2>
            <div className="flex flex-col md:flex-row gap-6 md:gap-8">
              {qrDataUrl && (
                <div className="shrink-0 self-center md:self-start text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrDataUrl} alt={t('qr')} width={200} height={200} className="rounded-lg border border-slate-100" />
                  <p className="mt-2 text-xs text-slate-400">{t('scanInApp')}</p>
                </div>
              )}
              <div className="flex-1 min-w-0">
                {invoice.sender_bank && invoice.sender_bank !== invoice.sender_iban && <Row label={t('accountNumber')} value={invoice.sender_bank} copy={copy} />}
                {invoice.sender_iban && <Row label="IBAN" value={invoice.sender_iban} copy={copy} />}
                <Row label={t('amount')} value={money(Number(invoice.total))} />
                {invoice.variable_symbol && <Row label={t('reference')} value={invoice.variable_symbol} copy={copy} />}
              </div>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-slate-100 bg-white p-6 md:p-8 shadow-sm space-y-8">
          <div className="grid gap-6 sm:grid-cols-2">
            <Party
              title={t('supplier')}
              name={invoice.sender_name}
              lines={[senderAddress, invoice.sender_ico && `${senderIds.company}: ${invoice.sender_ico}`, invoice.sender_dic && `${senderIds.vat ?? t('vatId')}: ${invoice.sender_dic}`, invoice.sender_email]}
            />
            <Party
              title={t('customer')}
              name={invoice.client_name}
              lines={[clientAddress, invoice.client_ico && `${clientIds.company}: ${invoice.client_ico}`, invoice.client_dic && `${clientIds.vat ?? t('vatId')}: ${invoice.client_dic}`]}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400 border-b border-slate-100">
                  <th className="pb-2 font-medium">{t('colItem')}</th>
                  <th className="pb-2 font-medium text-right whitespace-nowrap">{t('colQtyFull')}</th>
                  <th className="pb-2 font-medium text-right whitespace-nowrap pl-4">{t('colAmount')}</th>
                  {showRates && <th className="pb-2 font-medium text-right pl-4">{t('vat')}</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={item.id ?? i} className="border-b border-slate-50 last:border-0">
                    <td className="py-3 text-slate-900">{item.description}</td>
                    <td className="py-3 text-right text-slate-600 whitespace-nowrap">{item.quantity} {item.unit}</td>
                    <td className="py-3 text-right text-slate-900 whitespace-nowrap pl-4">
                      {money(lineAmount(item))}
                    </td>
                    {showRates && <td className="py-3 text-right text-slate-500 pl-4">{item.vat_rate} %</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto w-full sm:w-72 space-y-1.5 text-sm">
            {showRates &&
              vatBreakdown.map(b => (
                <div key={b.rate} className="flex justify-between text-slate-500">
                  <span>{t('baseRow', { rate: b.rate })}</span>
                  <span>{money(b.base)}</span>
                </div>
              ))}
            {/* storno má DPH zápornou, i tu je potřeba ukázat */}
            {invoice.vat_payer && Number(invoice.vat_amount) !== 0 && (
              <div className="flex justify-between text-slate-500">
                <span>{t('vat')}</span>
                <span>{money(Number(invoice.vat_amount))}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-100 text-base font-semibold text-slate-900">
              <span>{t('recapTotal')}</span>
              <span>{money(Number(invoice.total))}</span>
            </div>
            {invoice.vat_payer && invoice.reverse_charge && (
              <p className="pt-2 text-xs text-amber-700">{ctx.reverseChargeNote}</p>
            )}
          </div>

          {invoice.notes && <p className="text-sm text-slate-500 whitespace-pre-line border-t border-slate-100 pt-4">{invoice.notes}</p>}
        </section>

        <p className="text-center text-xs text-slate-400 pt-2">
          {t('issuedVia')} <Link href="/" locale={ctx.locale} className="underline underline-offset-2 hover:text-slate-600">Fakturo</Link>
        </p>
      </div>
    </main>
  )
}
