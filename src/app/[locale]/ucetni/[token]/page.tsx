import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { FileDown } from 'lucide-react'
import { createServiceClient } from '@/lib/supabase'
import { accountantOwner } from '@/lib/accountant'
import { getUserRegion } from '@/lib/userCountry'
import { exportFormatsFor } from '@/lib/exportFormats'
import { formatCurrency, formatDate } from '@/lib/utils'
import { isLocale } from '@/lib/countries'
import { AccountingExport } from '@/components/AccountingExport'

// Sdílený odkaz pro účetní: jen čtení a exporty. Do vyhledávačů ani přes referrer se dostat nesmí.
export const dynamic = 'force-dynamic'
export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const params = await paramsPromise
  const t = await getTranslations({ locale: isLocale(params.locale) ? params.locale : 'cs', namespace: 'accountantPage' })
  return { title: t('metaTitle'), robots: { index: false, follow: false }, referrer: 'no-referrer' }
}

const button = 'inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium px-3.5 py-1.5 rounded-lg transition shadow-sm'

export default async function AccountantPage({ params: paramsPromise, searchParams: searchParamsPromise }: { params: Promise<{ token: string; locale: string }>; searchParams: Promise<{ rok?: string }> }) {
  const params = await paramsPromise
  const searchParams = await searchParamsPromise
  const owner = await accountantOwner(params.token)
  if (!owner) notFound()

  const t = await getTranslations({ locale: isLocale(params.locale) ? params.locale : 'cs', namespace: 'accountantPage' })
  const { country } = await getUserRegion(owner.id)
  const thisYear = new Date().getFullYear()
  const year = Number(searchParams.rok) || thisYear
  const db = createServiceClient()
  const { data } = await db
    .from('invoices')
    .select('invoice_number, issue_date, client_name, total, currency, status, public_token, invoice_type')
    .eq('user_id', owner.id)
    .in('invoice_type', ['faktura', 'opravny', 'ddpp'])
    .in('status', ['sent', 'paid', 'overdue', 'cancelled'])
    .gte('issue_date', `${year}-01-01`)
    .lte('issue_date', `${year}-12-31`)
    .order('issue_date', { ascending: false })
  const invoices = data ?? []
  const q = `ucetni=${encodeURIComponent(params.token)}`

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { name: owner.full_name || t('someone') })}</p>
        </div>

        <section className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-4">
          <h2 className="font-semibold text-slate-900">{t('downloadsTitle')}</h2>
          <AccountingExport formats={exportFormatsFor(country.code)} yearLabel={t('year')} token={params.token} />
          <div className="flex flex-wrap gap-2">
            <a href={`/api/export/csv?type=invoices&${q}`} className={button}>{t('csvInvoices')}</a>
            <a href={`/api/export/csv?type=clients&${q}`} className={button}>{t('csvClients')}</a>
            <a href={`/api/export/csv?type=expenses&${q}`} className={button}>{t('csvExpenses')}</a>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold text-slate-900">{t('invoicesTitle', { year })}</h2>
            <div className="flex gap-1">
              {Array.from({ length: 5 }, (_, i) => thisYear - i).map(y => (
                <a key={y} href={`?rok=${y}`} className={`px-2.5 py-1 rounded-lg text-sm ${y === year ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{y}</a>
              ))}
            </div>
          </div>
          {invoices.length === 0 ? (
            <p className="text-sm text-slate-400">{t('empty')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {invoices.map(inv => (
                <li key={inv.invoice_number} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">{inv.invoice_number} · {inv.client_name}</p>
                    <p className="text-xs text-slate-400">{formatDate(inv.issue_date, country.formatLocale)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-slate-900">{formatCurrency(Number(inv.total), inv.currency, country.formatLocale)}</span>
                    {inv.public_token && (
                      <a href={`/api/pdf/public/${inv.public_token}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
                        <FileDown className="h-4 w-4" />PDF
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-xs text-slate-400">{t('footer')}</p>
      </div>
    </main>
  )
}
