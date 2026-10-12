import { auth } from '@clerk/nextjs/server'
import { getTranslations } from 'next-intl/server'
import { createServiceClient } from '@/lib/supabase'
import { getUserPlan, isPaid } from '@/lib/plan'
import { getUserRegion } from '@/lib/userCountry'
import { taxModuleFor } from '@/lib/tax'
import { TaxEstimateClient } from '@/components/TaxEstimateClient'
import { CountryTaxEstimate } from '@/components/tax/CountryTaxEstimate'
import { ProUpsell } from '@/components/ProUpsell'
import type { TaxData } from '@/components/tax/types'

// Letošní příjmy (zaplacené faktury) a výdaje v domácí měně uživatele.
async function loadTaxData(userId: string, year: number, currency: string): Promise<TaxData> {
  const from = `${year}-01-01`
  const to = `${year}-12-31`
  const db = createServiceClient()
  const [{ data: invoices }, { data: expenses }] = await Promise.all([
    db.from('invoices').select('subtotal, status, currency, vat_payer, invoice_type, issue_date').eq('user_id', userId).gte('issue_date', from).lte('issue_date', to).order('issue_date', { ascending: false }),
    db.from('expenses').select('amount, currency').eq('user_id', userId).gte('date', from).lte('date', to),
  ])

  // Faktury a opravné doklady (záporné částky); stornovaný pár má stav cancelled a do součtů nevstupuje
  const invoiceRows = (invoices ?? []).filter(i => i.invoice_type === 'faktura' || i.invoice_type === 'opravny')
  const home = invoiceRows.filter(i => (i.currency ?? 'CZK') === currency)
  const sum = (rows: { subtotal: number }[]) => rows.reduce((acc, r) => acc + Number(r.subtotal ?? 0), 0)
  const paidRows = home.filter(i => i.status === 'paid')
  const pendingRows = home.filter(i => i.status === 'sent' || i.status === 'overdue')
  const expenseRows = (expenses ?? []).filter(e => (e.currency ?? 'CZK') === currency)

  return {
    incomePaid: Math.round(sum(paidRows)),
    incomePending: Math.round(sum(pendingRows)),
    paidCount: paidRows.length,
    expenses: Math.round(expenseRows.reduce((acc, e) => acc + Number(e.amount ?? 0), 0)),
    expenseCount: expenseRows.length,
    skippedForeign: invoiceRows.length - home.length + (expenses ?? []).length - expenseRows.length,
    vatPayer: Boolean(invoiceRows[0]?.vat_payer),
  }
}

export default async function TaxPage() {
  const { userId } = await auth()
  if (!userId) return null

  const [plan, { country }] = await Promise.all([getUserPlan(userId), getUserRegion(userId)])
  const paid = isPaid(plan)
  const now = new Date()
  const year = now.getFullYear()
  const startOfYear = new Date(year, 0, 1).getTime()
  const endOfYear = new Date(year + 1, 0, 1).getTime()
  const yearFraction = Math.min(1, Math.max(0.01, (now.getTime() - startOfYear) / (endOfYear - startOfYear)))

  // Česko má podrobnou kalkulačku (paušály, paušální daň), ostatní země obecný model z lib/tax
  if (country.code === 'CZ' || !taxModuleFor(country.code)) {
    if (!paid) return <TaxEstimateClient isPaidPlan={false} year={year} yearFraction={1} data={null} />
    return <TaxEstimateClient isPaidPlan year={year} yearFraction={yearFraction} data={await loadTaxData(userId, year, 'CZK')} />
  }

  if (!paid) {
    const t = await getTranslations('taxEstimate')
    return (
      <div className="space-y-6 max-w-page">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitleFree')}</p>
        </div>
        <ProUpsell title={t('upsellTitle')} description={t('upsellText')} minPlan="start" />
      </div>
    )
  }

  return <CountryTaxEstimate year={year} yearFraction={yearFraction} data={await loadTaxData(userId, year, country.currency)} />
}
