import { auth } from '@clerk/nextjs/server'
import { createHash } from 'node:crypto'
import { getLocale, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { createServiceClient } from '@/lib/supabase'
import { getUserRegion } from '@/lib/userCountry'
import { convert, getCnbRates } from '@/lib/fx'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid, distinctClients, FREE_CLIENT_LIMIT } from '@/lib/plan'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Plus, FileText } from 'lucide-react'
import type { Invoice, Expense } from '@/types'
import { FinanceDashboardGrid } from '@/components/FinanceDashboardGrid'
import { ProUpsell } from '@/components/ProUpsell'
import { StatusBadge } from '@/components/ui/badge'
import { FirstInvoiceGuide } from '@/components/onboarding/FirstInvoiceGuide'
import { supplierOnboardingProgress } from '@/lib/onboarding'
import { OverdueAlert } from '@/components/dashboard/OverdueAlert'
import { netProfitExVat, paidRevenueExVat, vatDueForMonth } from '@/lib/dashboardFinance'

interface MonthRow {
  month: string
  label: string
  subtotal: number
  vatAmount: number
  total: number
  paidTotal: number
  invoiceCount: number
}

// Částky přepočtené do domácí měny uživatele (toHome), názvy měsíců v jazyce rozhraní.
function buildMonthRows(invoices: Invoice[], locale: string, toHome: (amount: number, currency: string) => number): MonthRow[] {
  const map = new Map<string, MonthRow>()
  for (const inv of invoices) {
    const key = inv.issue_date?.slice(0, 7) ?? ''
    if (!key) continue
    const [year, month] = key.split('-')
    const label = new Date(Number(year), Number(month) - 1, 1)
      .toLocaleString(locale, { month: 'long', year: 'numeric' })
    const existing = map.get(key) ?? { month: key, label, subtotal: 0, vatAmount: 0, total: 0, paidTotal: 0, invoiceCount: 0 }
    existing.invoiceCount++
    existing.subtotal += toHome(Number(inv.subtotal), inv.currency)
    existing.vatAmount += toHome(Number(inv.vat_amount), inv.currency)
    existing.total += toHome(Number(inv.total), inv.currency)
    if (inv.status === 'paid') existing.paidTotal += toHome(Number(inv.total), inv.currency)
    map.set(key, existing)
  }
  return Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month))
}

const CAT_COLORS: Record<string, string> = {
  // Klidná škála od černé po světle šedou, zelená jen pro jednu kategorii — žádná duha.
  software:  '#0c0c0e',
  hardware:  '#475569',
  marketing: '#16a34a',
  kancelar:  '#94a3b8',
  cestovne:  '#cbd5e1',
  ostatni:   '#e2e8f0',
}
const CATEGORY_KEYS = ['software', 'hardware', 'marketing', 'kancelar', 'cestovne', 'sluzby', 'ostatni']

export default async function DashboardPage() {
  const { userId } = await auth()
  if (!userId) return null

  const t = await getTranslations('dashboard')
  const tCat = await getTranslations('expenseCategories')
  const locale = await getLocale()
  const { country: home } = await getUserRegion(userId)
  const money = (n: number, currency: string = home.currency) => formatCurrency(n, currency, home.formatLocale)

  const db = createServiceClient()
  const { data: userData } = await db.from('users').select('plan, email, dashboard_layout').eq('id', userId).single()
  const plan = getEffectivePlan(userData?.plan ?? 'free', userData?.email)
  const paidPlan = isPaid(plan)

  const { data: invData } = await db.from('invoices').select('*').eq('user_id', userId).order('issue_date', { ascending: false })
  // Free: faktur neomezeně, počítají se odběratelé
  const planLabel = plan === 'pro' ? t('planPro') : plan === 'start' ? t('planStart') : t('planFree', { count: distinctClients(invData ?? []).size, limit: FREE_CLIENT_LIMIT })
  const allInvoices = (invData ?? []) as Invoice[]
  // Reuse the existing invoice query. Profile readiness never leaves the server as
  // names, addresses or banking details; the guide receives only boolean steps.
  const hasInvoice = allInvoices.some(invoice => invoice.invoice_type !== 'nabidka' && invoice.invoice_type !== 'ddpp')
  const [{ data: onboardingProfiles, error: profileError }, { count: savedClientCount, error: clientError }] = await Promise.all([
    hasInvoice ? Promise.resolve({ data: [], error: null }) : db.from('sender_profiles').select('name,address,city,zip,bank_account,iban').eq('user_id', userId).order('is_default', { ascending: false }).order('id', { ascending: true }).limit(1),
    db.from('clients').select('id', { count: 'exact', head: true }).eq('user_id', userId),
  ])
  const onboarding = invData && !profileError && !clientError ? (
    <FirstInvoiceGuide scope={createHash('sha256').update(userId).digest('hex')} locale={locale} progress={{ ...supplierOnboardingProgress(onboardingProfiles?.[0] ?? null), client: (savedClientCount ?? 0) > 0, invoice: hasInvoice }} />
  ) : null
  // Do částek se nepočítají nabídky (nejsou fakturace) ani DDPP (platbu už nese zálohová faktura);
  // stornovaný pár (faktura + stornovací doklad) má stav cancelled a vypadne sám
  const invoices = allInvoices.filter(i => i.invoice_type !== 'nabidka' && i.invoice_type !== 'ddpp')
  const today = new Date().toISOString().slice(0, 10)
  // Součty v domácí měně uživatele — faktury v jiných měnách se přepočtou kurzem ČNB
  const rates = await getCnbRates()
  const toHome = (amount: number, currency: string) => convert(amount, currency || 'CZK', home.currency, rates)
  const overdueIds = invoices.filter(i => i.status === 'sent' && i.due_date < today).map(i => String(i.id)).sort()
  const overdueCount = overdueIds.length

  const header = (
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
      <p className="text-sm text-slate-400 mt-0.5">{planLabel}</p>
    </div>
  )

  const overdueAlert = overdueCount > 0 && (
    <OverdueAlert
      scope={createHash('sha256').update(userId).digest('hex')}
      overdueIds={overdueIds}
      label={t('overdueAlert', { count: overdueCount })}
      showLabel={t('show')}
      dismissLabel={t('overdueDismiss')}
    />
  )

  // Free: jen holé počty a poslední faktury z invoices — bez výdajů/marže/grafů, to je Start+Pro.
  if (!paidPlan) {
    const stats = {
      total: invoices.length,
      paid: invoices.filter(i => i.status === 'paid').length,
      revenue: invoices.filter(i => i.status === 'paid').reduce((s, i) => s + toHome(Number(i.total), i.currency), 0),
      pending: invoices.filter(i => i.status === 'sent' && i.due_date >= today).reduce((s, i) => s + toHome(Number(i.total), i.currency), 0),
    }
    const recent = allInvoices.slice(0, 8)

    return (
      <div className="space-y-8 max-w-page">
        {header}
        {onboarding}
        {overdueAlert}

        {/* Jedno velké číslo (příjem), zbytek tichý. */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5 md:p-6">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{t('totalIncome')}</p>
            <p className="mt-2 text-4xl md:text-5xl font-semibold tracking-[-0.035em] text-slate-900 tabular-nums leading-none break-words">
              {money(stats.revenue)}
            </p>
            <p className="mt-3 text-sm text-slate-500">{t('paidCount', { count: stats.paid })}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5 flex flex-col justify-end">
            <p className="text-xs text-slate-400">{t('pending')}</p>
            <p className="mt-1 text-lg font-semibold text-slate-700 tabular-nums leading-tight break-words">{money(stats.pending)}</p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5 flex flex-col justify-end">
            <p className="text-xs text-slate-400">{t('overdue')}</p>
            <p className={`mt-1 text-lg font-semibold tabular-nums leading-tight ${overdueCount > 0 ? 'text-red-600' : 'text-slate-700'}`}>{overdueCount}</p>
          </div>
        </div>

        {/* Na širokém monitoru poslední faktury vlevo a nabídka Startu vedle, ať stránka nepůsobí prázdně. */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 xl:items-start">
        <div className="xl:order-2">
          <ProUpsell
            title={t('upsellTitle')}
            description={t('upsellText')}
            minPlan="start"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden xl:order-1 xl:col-span-2">
          <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">{t('recent')}</h2>
            <Link href="/invoices" className="text-xs text-brand hover:underline">{t('showAll')}</Link>
          </div>
          {!recent.length ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-slate-300" />
              </div>
              <p className="text-sm font-medium text-slate-500">{t('emptyTitle')}</p>
              <p className="text-xs text-slate-400 mt-1">{t('emptyText')}</p>
              <Link href="/invoices/new" className="mt-5 inline-flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-dark transition">
                <Plus className="h-4 w-4" />
                {t('createInvoice')}
              </Link>
              <Link href="/import" className="mt-3 text-xs text-slate-500 underline underline-offset-2 hover:text-slate-900">
                {t('importHint')}
              </Link>
            </div>
          ) : (
            <div className="stagger divide-y divide-slate-50">
              {recent.map(inv => (
                <Link key={inv.id} href={`/invoices/${inv.id}`} className="flex items-center gap-3 px-4 md:px-6 py-4 hover:bg-slate-50 transition group">
                  <div className="h-9 w-9 bg-brand-soft rounded-xl flex items-center justify-center shrink-0">
                    <FileText className="h-4 w-4 text-slate-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 text-sm group-hover:text-brand transition truncate">{inv.client_name}</p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">#{inv.invoice_number} · {t('dueOn', { date: formatDate(inv.due_date, home.formatLocale) })}</p>
                  </div>
                  <StatusBadge status={inv.status} dueDate={inv.due_date} />
                  <span className="font-semibold text-slate-800 text-sm shrink-0 text-right tabular-nums">{money(inv.total, inv.currency)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        </div>
      </div>
    )
  }

  const { data: expData } = await db.from('expenses').select('*').eq('user_id', userId).order('date', { ascending: false })
  const expenses = (expData ?? []) as Expense[]


  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + toHome(Number(i.total), i.currency), 0)
  // DPH k odvodu za aktuální měsíc podle DUZP (vč. DDPP, bez zálohových faktur), ne podle zaplacení
  const totalVat = vatDueForMonth(allInvoices, today.slice(0, 7), toHome)
  const totalPending = invoices.filter(i => i.status === 'sent' && i.due_date >= today).reduce((s, i) => s + toHome(Number(i.total), i.currency), 0)
  const totalOverdue = invoices.filter(i => i.status === 'sent' && i.due_date < today).reduce((s, i) => s + toHome(Number(i.total), i.currency), 0)
  const totalExpenses = expenses.reduce((s, e) => s + toHome(Number(e.amount), e.currency), 0)
  // Zisk bez DPH: DPH z faktur patří státu, takže se počítá ze základu zaplacených faktur
  const revenueExVat = paidRevenueExVat(invoices, toHome)
  const netProfit = netProfitExVat(invoices, expenses, toHome)

  const monthRows = buildMonthRows(invoices, locale, toHome)

  // Build last 12 months chart data
  const now = new Date()
  const chartMonths = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleString(locale, { month: 'short' })
    const revenue = invoices
      .filter(inv => inv.status === 'paid' && inv.issue_date?.startsWith(key))
      .reduce((s, inv) => s + toHome(Number(inv.total), inv.currency), 0)
    const exp = expenses
      .filter(e => e.date?.startsWith(key))
      .reduce((s, e) => s + toHome(Number(e.amount), e.currency), 0)
    return { label, revenue, expenses: exp }
  })

  // Expense breakdown by category
  const catTotals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + toHome(Number(e.amount), e.currency)
    return acc
  }, {} as Record<string, number>)

  const catSlices = Object.entries(catTotals)
    .filter(([, v]) => v > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([key, amount]) => ({
      label: CATEGORY_KEYS.includes(key) ? tCat(key as 'ostatni') : key,
      amount: Math.round(amount),
      color: CAT_COLORS[key] ?? '#94a3b8',
    }))

  // Extra agregace pro rozšířený katalog widgetů
  const avgInvoiceValue = invoices.length ? invoices.reduce((s, i) => s + toHome(Number(i.total), i.currency), 0) / invoices.length : 0
  const marginPct = revenueExVat > 0 ? (netProfit / revenueExVat) * 100 : 0

  const STATUS_COLORS: Record<string, string> = { draft: '#94a3b8', sent: '#3b82f6', paid: '#10b981', cancelled: '#ef4444' }
  const statusCounts = invoices.reduce((acc, i) => { acc[i.status] = (acc[i.status] ?? 0) + 1; return acc }, {} as Record<string, number>)
  const statusSlices = Object.entries(statusCounts)
    .filter(([, v]) => v > 0)
    .map(([key, amount]) => ({ label: key, amount, color: STATUS_COLORS[key] ?? '#94a3b8' }))

  const CURRENCY_COLORS: Record<string, string> = { CZK: '#0c0c0e', EUR: '#0ea5e9', USD: '#10b981', GBP: '#6366f1', PLN: '#f59e0b' }
  const currencyTotals = invoices.reduce((acc, i) => { acc[i.currency] = (acc[i.currency] ?? 0) + Number(i.total); return acc }, {} as Record<string, number>)
  const currencySlices = Object.entries(currencyTotals)
    .filter(([, v]) => v > 0)
    // Částka zůstává v původní měně, velikost výseče podle přepočtu — 1 000 € není 1 000 Kč
    .map(([key, amount]) => ({ label: key, amount: Math.round(amount), weight: toHome(amount, key), color: CURRENCY_COLORS[key] ?? '#94a3b8' }))

  const weeklyRevenue = Array.from({ length: 8 }, (_, i) => {
    const weekStart = new Date(now.getTime() - (7 - i) * 7 * 86400000)
    const weekEnd = new Date(weekStart.getTime() + 7 * 86400000)
    const revenue = invoices
      .filter(inv => inv.status === 'paid' && inv.issue_date >= weekStart.toISOString().slice(0, 10) && inv.issue_date < weekEnd.toISOString().slice(0, 10))
      .reduce((s, inv) => s + toHome(Number(inv.total), inv.currency), 0)
    return { label: weekStart.toLocaleDateString(locale, { day: 'numeric', month: 'numeric' }), revenue }
  })

  const clientTotals = invoices
    .filter(i => i.status === 'paid')
    .reduce((acc, i) => { acc[i.client_name] = (acc[i.client_name] ?? 0) + toHome(Number(i.total), i.currency); return acc }, {} as Record<string, number>)
  const topClients = Object.entries(clientTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([name, amount]) => ({ name, amount: Math.round(amount) }))

  const overdueList = invoices
    .filter(i => i.status === 'sent' && i.due_date < today)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 5)
    .map(i => ({ id: i.id, clientName: i.client_name, invoiceNumber: i.invoice_number, total: Number(i.total), currency: i.currency, daysOverdue: Math.round((new Date(today).getTime() - new Date(i.due_date).getTime()) / 86400000) }))

  const recentList = invoices
    .slice(0, 5)
    .map(i => ({ id: i.id, clientName: i.client_name, invoiceNumber: i.invoice_number, total: Number(i.total), currency: i.currency, status: i.status }))

  const in7Days = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  const dueSoonList = invoices
    .filter(i => i.status === 'sent' && i.due_date >= today && i.due_date <= in7Days)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 5)
    .map(i => ({ id: i.id, clientName: i.client_name, invoiceNumber: i.invoice_number, total: Number(i.total), currency: i.currency, dueDate: i.due_date }))

  return (
    <div className="space-y-6 max-w-page">
      {header}
      {onboarding}
      {overdueAlert}

      <FinanceDashboardGrid
        stats={{
          totalRevenue,
          totalExpenses,
          netProfit,
          totalVat,
          totalPendingAndOverdue: totalPending + totalOverdue,
          avgInvoiceValue,
          marginPct,
          clientCount: savedClientCount ?? 0,
        }}
        chartMonths={chartMonths}
        catSlices={catSlices}
        statusSlices={statusSlices}
        currencySlices={currencySlices}
        weeklyRevenue={weeklyRevenue}
        topClients={topClients}
        overdueList={overdueList}
        recentList={recentList}
        dueSoonList={dueSoonList}
        monthRows={monthRows}
        invoiceCount={invoices.length}
        initialLayout={userData?.dashboard_layout ?? null}
      />
    </div>
  )
}
