import { useTranslations } from 'next-intl'
import { Plus, Search, FileText, Building2, Mail, Pencil, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { T, seg, typed } from './timeline'
import { useDemoLocale } from '../demo/useDemoLocale'

type Ymd = [number, number, number]
// Stejná tabulka jako v appce (invoices/page.tsx): odběratel, číslo, vystaveno, splatnost, stav, částka.
// name: index do appDemo.clientNames nebo klíč jména ze sdílených ukázek (demo.*)
export const INVOICES: { name: string; num: string; issued: Ymd; due: Ymd; status: 'draft' | 'sent' | 'paid' | 'overdue'; czk: number }[] = [
  { name: 'c0', num: '2026/044', issued: [2026, 9, 24], due: [2026, 10, 8], status: 'draft', czk: 10890 },
  { name: 'c1', num: '2026/043', issued: [2026, 9, 24], due: [2026, 10, 8], status: 'sent', czk: 15730 },
  { name: 'customerName', num: '2026/042', issued: [2026, 9, 24], due: [2026, 10, 4], status: 'paid', czk: 24850 },
  { name: 'payer2', num: '2026/041', issued: [2026, 9, 10], due: [2026, 9, 24], status: 'paid', czk: 18200 },
  { name: 'payer3', num: '2026/040', issued: [2026, 9, 2], due: [2026, 9, 16], status: 'paid', czk: 12000 },
  { name: 'c2', num: '2026/039', issued: [2026, 8, 28], due: [2026, 9, 11], status: 'overdue', czk: 12400 },
]

// Jména z ukázek: c0…c4 = appDemo.clientNames, jinak demo.<klíč>
export function useDemoName() {
  const tr = useTranslations('appDemo')
  const td = useTranslations('demo')
  const names = tr.raw('clientNames') as string[]
  return (key: string) => key.startsWith('c') && /^c\d$/.test(key) ? names[Number(key.slice(1))] : td(key as 'customerName')
}
const COLS = 'grid grid-cols-[minmax(0,1fr)_5.5rem_5.75rem_5.75rem_7rem_6.5rem] items-center gap-3'

export const BADGE = {
  draft: ['statusDraft', 'bg-slate-100 text-slate-500'],
  sent: ['tabSent', 'bg-blue-50 text-blue-600'],
  paid: ['tabPaid', 'bg-emerald-50 text-emerald-600'],
  overdue: ['tabOverdue', 'bg-red-50 text-red-600'],
} as const

const TABS = [['all', 'tabAll', 6], ['sent', 'tabSent', 1], ['paid', 'tabPaid', 3], ['overdue', 'tabOverdue', 1], ['draft', 'tabDrafts', 1], ['nabidka', 'tabQuotes', 0]] as const

export function InvoicesPage({ t }: { t: number }) {
  const tr = useTranslations('appDemo')
  const { money, date } = useDemoLocale()
  const nameOf = useDemoName()
  const filtered = t >= T.filterOverdue
  const hide = seg(t, [T.filterOverdue, T.filterOverdue + 0.35])
  const active = filtered ? 'overdue' : 'all'
  return (
    <div className="space-y-5 max-w-[824px]">
      <div className="flex items-center justify-between">
        <p className="text-2xl font-semibold text-slate-900">{tr('invoices')}</p>
        <span className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium"><Plus className="h-4 w-4" />{tr('newInvoice')}</span>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="flex items-center gap-1 px-4 pt-4 border-b border-slate-100">
          {TABS.map(([id, label, n]) => (
            <span key={id} data-tab={id} className={cn('flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 whitespace-nowrap', active === id ? 'border-brand text-brand' : 'border-transparent text-slate-500')}>
              {tr(label)}{n > 0 && <span className={cn('text-xs px-1.5 py-0.5 rounded-full', active === id ? 'bg-brand-soft text-brand' : 'bg-slate-100 text-slate-400')}>{n}</span>}
            </span>
          ))}
        </div>
        <div className="px-4 py-3 border-b border-slate-50">
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm text-slate-400"><Search className="h-4 w-4" />{tr('search')}</div>
        </div>
        <div className={cn(COLS, 'px-5 py-2.5 border-b border-slate-100 text-[11px] font-medium uppercase tracking-wider text-slate-400')}>
          <span className="pl-12">{tr('colCustomer')}</span><span>{tr('colNumber')}</span><span>{tr('colIssued')}</span><span>{tr('colDue')}</span><span>{tr('colStatus')}</span><span className="text-right">{tr('colAmount')}</span>
        </div>
        <div className="divide-y divide-slate-50">
          {INVOICES.map(inv => {
            const out = inv.status !== 'overdue' ? hide : 0
            if (out >= 1) return null
            const [labelKey, cls] = BADGE[inv.status]
            const label = tr(labelKey)
            return (
              <div key={inv.num} className={cn(COLS, 'px-5 overflow-hidden')} style={{ height: 58 * (1 - out), opacity: 1 - out }}>
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-9 w-9 bg-brand-soft rounded-xl flex items-center justify-center shrink-0"><FileText className="h-4 w-4 text-slate-500" /></div>
                  <p className="font-medium text-slate-800 text-sm truncate">{nameOf(inv.name)}</p>
                </div>
                <span className="text-sm tabular-nums text-slate-600">{inv.num}</span>
                <span className="text-sm tabular-nums text-slate-500">{date(...inv.issued)}</span>
                <span className={cn('text-sm tabular-nums', inv.status === 'overdue' ? 'text-red-600' : 'text-slate-500')}>{date(...inv.due)}</span>
                <span><span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium', cls)}>{label}</span></span>
                <span className="text-right font-semibold text-slate-800 text-sm tabular-nums">{money(inv.czk)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export const CLIENTS = [
  { name: 'customerName', ico: '31415926' },
  { name: 'c1', ico: '16180339' },
  { name: 'payer2', ico: '14142135' },
  { name: 'payer3', ico: '17320508' },
  { name: 'c2', ico: '22360679' },
  { name: 'c0', ico: '26457513' },
]

export function ClientsPage({ t }: { t: number }) {
  const tr = useTranslations('appDemo')
  const nameOf = useDemoName()
  const cities = tr.raw('clientCities') as string[]
  const emails = tr.raw('clientEmails') as string[]
  const q = typed('pix', t, T.searchType)
  const typing = t >= T.searchType[0] - 0.3
  const hide = seg(t, [T.searchType[1], T.searchType[1] + 0.3])
  const hover = t >= T.searchType[1] + 0.9 && t < 14.4
  return (
    <div className="space-y-5 max-w-[824px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-semibold text-slate-900">{tr('clients')}</p>
          <p className="text-sm text-slate-400 mt-0.5">{tr('clientsCount')}</p>
        </div>
        <span className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-xl text-sm font-medium"><Plus className="h-4 w-4" />{tr('newClient')}</span>
      </div>
      <div className={cn('flex items-center gap-2 pl-3 pr-4 py-2.5 text-sm border rounded-xl bg-white', typing ? 'border-transparent ring-2 ring-brand-soft' : 'border-slate-200')}>
        <Search className="h-4 w-4 text-slate-400" />
        {q ? <span className="text-slate-900">{q}</span> : <span className="text-slate-400">{tr('clientSearch')}</span>}
      </div>
      <div className="grid grid-cols-3 gap-4">
        {CLIENTS.map((c, i) => {
          const out = i > 0 ? hide : 0
          if (out >= 1) return null
          const hov = i === 0 && hover
          const name = nameOf(c.name)
          return (
            <div key={c.ico} className={cn('bg-white rounded-2xl border border-slate-100 p-4 transition-shadow', hov ? 'shadow-md' : 'shadow-sm')} style={{ opacity: 1 - out, transform: `scale(${1 - out * 0.04})` }}>
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 bg-brand-soft rounded-xl flex items-center justify-center text-brand font-bold text-sm">{name[0]}</div>
                <div className={cn('flex gap-1 transition-opacity', hov ? 'opacity-100' : 'opacity-0')}><Pencil className="h-7 w-7 p-2 text-slate-400" /><Trash2 className="h-7 w-7 p-2 text-slate-400" /></div>
              </div>
              <p className="font-medium text-slate-800 text-sm truncate">{name}</p>
              <div className="mt-1.5 space-y-1 text-xs text-slate-400">
                <p className="flex items-center gap-1"><Building2 className="h-3 w-3" />{tr('companyId', { id: c.ico })}</p>
                <p className="flex items-center gap-1 truncate"><Mail className="h-3 w-3" />{emails[i]}</p>
                <p>{cities[i]}</p>
              </div>
              <p className="mt-3 text-xs font-medium text-brand">{tr('clientInvoices')}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
