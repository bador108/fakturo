import { useTranslations } from 'next-intl'
import { Lock, Search, Receipt, RefreshCw, Check, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/money'
import { REMINDER_DAY_OPTIONS } from '@/lib/reminderConfig'
import { useReminderLabels } from '@/components/reminders/useReminderLabels'
import { useDemoLocale } from '../demo/useDemoLocale'
import { INVOICES, CLIENTS, BADGE, useDemoName } from './ListPages'
import { ROWS as EXPENSE_ROWS, ADOBE } from './ExpensesPage'
import { TEMPLATES } from './SettingsPages'
import { IMPORT_ROWS } from './ImportPage'
import type { PageId } from './timeline'

// Čitelný náhled appky pro úzký displej (do 767 px). Ukazuje stejná data jako desktopová ukázka
// v hotovém stavu, ale v mobilním rozvržení: nejmenší text 12 px místo zmenšeného desktopu (3–5 px).

const REVENUE = [22, 31, 18, 26, 34, 29, 38, 27, 33, 41, 45, 76]
const EXPENSES = [6, 8, 5, 7, 9, 6, 10, 7, 8, 9, 11, 8]

function Title({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-3">
      <p className="text-[17px] font-semibold leading-tight tracking-tight text-fk-ink">{title}</p>
      {sub && <p className="mt-1 text-[12px] leading-snug text-fk-muted">{sub}</p>}
    </div>
  )
}

// Štítky stavu v tmavších odstínech než v desktopu, aby 12px text měl kontrast aspoň 4,5:1.
const BADGE_TONE = { draft: 'bg-fk-sunken text-fk-body', sent: 'bg-blue-50 text-blue-700', paid: 'bg-emerald-50 text-emerald-700', overdue: 'bg-red-50 text-red-700' } as const

const card = 'rounded-2xl border border-fk-line bg-fk-surface shadow-fk-card'

function Dashboard() {
  const tr = useTranslations('appDemo')
  const { money } = useDemoLocale()
  const stats = [
    { title: tr('statRevenue'), value: money(76150), color: '#16a34a' },
    { title: tr('statExpenses'), value: money(7899), color: '#f43f5e' },
    { title: tr('statProfit'), value: `+${money(68251)}`, color: '#059669', green: true },
    { title: tr('statPending'), value: money(28130), color: '#ef4444' },
  ]
  return (
    <>
      <Title title={tr('overview')} sub={tr('overviewSub')} />
      <div className="grid grid-cols-2 gap-2">
        {stats.map(s => (
          <div key={s.title} className={cn(card, 'p-3')}>
            <p className="flex items-center gap-1.5 text-[12px] font-medium leading-tight text-fk-body"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />{s.title}</p>
            <p className={cn('mt-1.5 text-[15px] font-bold tabular-nums', s.green ? 'text-emerald-700' : 'text-fk-ink')}>{s.value}</p>
          </div>
        ))}
      </div>
      <div className={cn(card, 'mt-2 p-3')}>
        <p className="text-[13px] font-semibold text-fk-ink-2">{tr('chartTitle')}</p>
        <div className="mt-1 flex gap-3 text-[12px] text-fk-muted">
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#16a34a]" />{tr('income')}</span>
          <span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-[#fb7185]" />{tr('expenses')}</span>
        </div>
        <div className="mt-3 flex h-24 items-end justify-between border-b border-fk-line">
          {REVENUE.map((r, i) => (
            <div key={i} className="flex items-end gap-[2px]">
              <span className="w-[9px] rounded-t-[2px] bg-[#16a34a]" style={{ height: (r / 80) * 92 }} />
              <span className="w-[5px] rounded-t-[2px] bg-[#fb7185]" style={{ height: (EXPENSES[i] / 80) * 92 }} />
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

function Invoices() {
  const tr = useTranslations('appDemo')
  const { money, date } = useDemoLocale()
  const nameOf = useDemoName()
  return (
    <>
      <Title title={tr('invoices')} />
      <div className="mb-2 flex gap-1.5 text-[12px] font-medium">
        <span className="rounded-full bg-fk-ink px-2.5 py-1 text-white">{tr('tabAll')} 6</span>
        <span className="rounded-full border border-fk-line-strong bg-fk-surface px-2.5 py-1 text-fk-body">{tr('tabOverdue')} 1</span>
      </div>
      <div className={cn(card, 'divide-y divide-fk-line')}>
        {INVOICES.slice(0, 5).map(inv => {
          const [labelKey] = BADGE[inv.status]
          return (
            <div key={inv.num} className="flex items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-fk-ink-2">{nameOf(inv.name)}</p>
                <p className={cn('mt-0.5 text-[12px] tabular-nums', inv.status === 'overdue' ? 'text-red-700' : 'text-fk-muted')}>{inv.num} · {tr('colDue')} {date(...inv.due)}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[14px] font-semibold tabular-nums text-fk-ink">{money(inv.czk)}</p>
                <span className={cn('mt-0.5 inline-block rounded-full px-2 py-0.5 text-[12px] font-medium', BADGE_TONE[inv.status])}>{tr(labelKey)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

function Clients() {
  const tr = useTranslations('appDemo')
  const nameOf = useDemoName()
  const cities = tr.raw('clientCities') as string[]
  return (
    <>
      <Title title={tr('clients')} sub={tr('clientsCount')} />
      <div className="mb-2 flex items-center gap-2 rounded-xl border border-fk-line-strong bg-fk-surface px-3 py-2 text-[13px] text-fk-muted"><Search className="h-4 w-4 shrink-0" /><span className="truncate">{tr('clientSearch')}</span></div>
      <div className={cn(card, 'divide-y divide-fk-line')}>
        {CLIENTS.slice(0, 4).map((c, i) => {
          const name = nameOf(c.name)
          return (
            <div key={c.ico} className="flex items-center gap-3 px-3 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-fk-accent-soft text-[14px] font-bold text-fk-accent-strong">{name[0]}</span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-fk-ink-2">{name}</p>
                <p className="mt-0.5 text-[12px] text-fk-muted">{tr('companyId', { id: c.ico })} · {cities[i]}</p>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

function Expenses() {
  const tr = useTranslations('appDemo')
  const { money, date, country } = useDemoLocale()
  return (
    <>
      <Title title={tr('expensesTitle')} sub={tr('expensesSub')} />
      <div className={cn(card, 'mb-2 px-3 py-2.5')}>
        <p className="text-[12px] text-fk-muted">{tr('expensesTotal', { currency: country.currency })}</p>
        <p className="text-[18px] font-bold tabular-nums text-fk-ink">{money(4500 + 2500 + 899)}</p>
      </div>
      <div className={cn(card, 'divide-y divide-fk-line')}>
        {[...EXPENSE_ROWS, ADOBE].map(r => (
          <div key={r.vendor} className="flex items-center gap-3 px-3 py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-fk-sunken"><Receipt className="h-4 w-4 text-fk-muted" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-fk-ink-2">{r.vendor}</p>
              <p className="mt-0.5 truncate text-[12px] text-fk-muted">{date(...r.date)} · {tr(r.cat)}</p>
            </div>
            <span className="shrink-0 text-[14px] font-semibold tabular-nums text-fk-ink">{money(r.czk)}</span>
          </div>
        ))}
      </div>
    </>
  )
}

function Recurring() {
  const tr = useTranslations('appDemo')
  const td = useTranslations('demo')
  const { date } = useDemoLocale()
  const clientName = (k: string) => k === 'c0' ? (tr.raw('clientNames') as string[])[0] : td(k as 'customerName')
  return (
    <>
      <Title title={tr('recurringTitle')} sub={tr('recurringSub')} />
      <div className={cn(card, 'divide-y divide-fk-line')}>
        {TEMPLATES.map(r => (
          <div key={r.name} className="flex items-center gap-3 px-3 py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-fk-accent-soft"><RefreshCw className="h-4 w-4 text-fk-accent-strong" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium text-fk-ink-2">{tr(r.name)}</p>
              <p className="mt-0.5 truncate text-[12px] text-fk-muted">{clientName(r.client)} · {tr(r.freq)}</p>
              <p className="text-[12px] text-fk-muted">{tr('next', { date: date(...r.next) })}</p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[12px] font-medium text-emerald-700">{tr('active')}</span>
          </div>
        ))}
      </div>
    </>
  )
}

function Reminders() {
  const tr = useTranslations('appDemo')
  const { dayOptionLabel } = useReminderLabels()
  const days = [3, -3, -7, -14, -30]
  return (
    <>
      <Title title={tr('remindersSection')} sub={tr('remindersText')} />
      <div className={cn(card, 'p-3')}>
        <p className="mb-1 text-[13px] font-medium text-fk-body">{tr('when')}</p>
        {REMINDER_DAY_OPTIONS.map(d => (
          <div key={d} className="flex h-8 items-center gap-2.5">
            <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded border', days.includes(d) ? 'border-fk-accent bg-fk-accent' : 'border-fk-line-strong')}>{days.includes(d) && <Check className="h-3 w-3 text-white" />}</span>
            <span className="text-[13px] text-fk-ink-2">{dayOptionLabel(d)}</span>
            {d < 0 && <span className="ml-auto text-[12px] text-red-700">{tr('afterDue')}</span>}
          </div>
        ))}
        <p className="mt-2 flex items-center gap-1 text-[13px] font-medium text-emerald-700"><Check className="h-3.5 w-3.5" />{tr('saved')}</p>
      </div>
    </>
  )
}

function Import() {
  const tr = useTranslations('appDemo')
  const td = useTranslations('demo')
  const { money, country } = useDemoLocale()
  const names = tr.raw('clientNames') as string[]
  const nameOf = (k: string) => k === 'customerName' ? td('customerName') : /^c\d$/.test(k) ? names[Number(k.slice(1))] : k
  return (
    <>
      <Title title={tr('importTitle')} sub={tr('importSub')} />
      <div className="mb-2 flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={2.5} />
        <div>
          <p className="text-[14px] font-semibold text-fk-ink">{tr('converted')}</p>
          <p className="mt-0.5 text-[12px] leading-snug text-fk-body">{tr('convertedNote')}</p>
        </div>
      </div>
      <div className={cn(card, 'divide-y divide-fk-line')}>
        {IMPORT_ROWS.map(([num, client, , czk]) => (
          <div key={num} className="flex items-center gap-2.5 px-3 py-2">
            <FileText className="h-4 w-4 shrink-0 text-fk-muted" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-fk-ink-2">{nameOf(client)}</p>
              <p className="text-[12px] tabular-nums text-fk-muted">{num}</p>
            </div>
            <span className="shrink-0 text-[13px] font-semibold tabular-nums text-fk-ink">{czk === null ? formatMoney(800, 'EUR', country.formatLocale, 2) : money(czk)}</span>
          </div>
        ))}
      </div>
    </>
  )
}

function Screen({ id }: { id: PageId }) {
  if (id === 'invoices') return <Invoices />
  if (id === 'clients') return <Clients />
  if (id === 'expenses') return <Expenses />
  if (id === 'recurring') return <Recurring />
  if (id === 'reminders') return <Reminders />
  if (id === 'import') return <Import />
  return <Dashboard />
}

export function MobilePreview({ id, path }: { id: PageId; path: string }) {
  return (
    <div className="overflow-hidden rounded-[22px] border border-fk-line bg-fk-canvas shadow-fk-raised">
      <div className="flex h-10 items-center justify-center border-b border-fk-line bg-fk-surface px-3">
        <span className="flex items-center gap-1.5 text-[12px] text-fk-muted"><Lock className="h-3 w-3" />fakturo.online/<span className="text-fk-ink-2">{path}</span></span>
      </div>
      <div className="p-3.5">
        <Screen id={id} />
      </div>
    </div>
  )
}
