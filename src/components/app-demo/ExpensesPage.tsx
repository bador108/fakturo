import { useTranslations } from 'next-intl'
import { Plus, Sparkles, Receipt, X, Loader2, Mail, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { T, seg, easeOut, typed } from './timeline'
import { useDemoLocale } from '../demo/useDemoLocale'

type Ymd = [number, number, number]
type ExpenseRow = { vendor: string; date: Ymd; note: 'wework' | 'metaAds' | 'adobe'; cat: 'catOffice' | 'catMarketing' | 'catSoftware'; vat: boolean; czk: number }
export const ROWS: ExpenseRow[] = [
  { vendor: 'WeWork', date: [2026, 9, 1], note: 'wework', cat: 'catOffice', vat: true, czk: 4500 },
  { vendor: 'Meta Ads', date: [2026, 9, 12], note: 'metaAds', cat: 'catMarketing', vat: false, czk: 2500 },
]
export const ADOBE: ExpenseRow = { vendor: 'Adobe', date: [2026, 9, 23], note: 'adobe', cat: 'catSoftware', vat: false, czk: 899 }

function Row({ r }: { r: ExpenseRow }) {
  const tr = useTranslations('appDemo')
  const { money, date } = useDemoLocale()
  return (
    <div className="flex items-center gap-3 px-6 h-[66px]">
      <div className="h-9 w-9 bg-slate-50 rounded-xl flex items-center justify-center shrink-0"><Receipt className="h-4 w-4 text-slate-400" /></div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-800 text-sm">{r.vendor}</p>
        <p className="text-xs text-slate-400 mt-0.5 truncate">{date(...r.date)} · {tr(r.note)}</p>
      </div>
      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">{tr(r.cat)}</span>
      {r.vat && <span className="text-xs font-medium px-2 py-1 rounded-full bg-emerald-50 text-emerald-600">{tr('vat')}</span>}
      <span className="w-[96px] text-right font-semibold text-slate-800 text-sm tabular-nums">{money(r.czk)}</span>
    </div>
  )
}

export function ExpensesPage({ t }: { t: number }) {
  const tr = useTranslations('appDemo')
  const { money, moneyRaw, amount, country } = useDemoLocale()
  const text = typed(tr('quickTyped', { amount: money(899, 0) }), t, T.quickType)
  const cleared = t >= T.modalIn
  const parsing = t >= T.parse && t < T.modalIn
  const rowP = easeOut(seg(t, T.rowIn))
  const total = amount(4500) + amount(2500) + amount(899) * rowP

  return (
    <div className="space-y-5 max-w-[824px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-semibold text-slate-900">{tr('expensesTitle')}</p>
          <p className="text-sm text-slate-400 mt-0.5">{tr('expensesSub')}</p>
        </div>
        <span className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium"><Plus className="h-4 w-4" />{tr('addExpense')}</span>
      </div>

      {/* Jako v appce: e-mailová schránka na účtenky a rychlé zadání vedle sebe */}
      <div className="grid grid-cols-2 gap-4 items-start">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-700"><Mail className="h-4 w-4" />{tr('byEmail')}</p>
        <p className="text-xs text-slate-400">{tr('byEmailText')}</p>
        <div className="flex items-center gap-2">
          <code className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 h-10 flex items-center text-[13px] text-slate-800">jana7f2c@uctenky.fakturo.online</code>
          <Copy className="h-4 w-4 text-slate-400" />
        </div>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-700"><Sparkles className="h-4 w-4" />{tr('quickEntry')}</p>
        <p className="text-xs text-slate-400">{tr('quickEntryText')}</p>
        <div className="flex gap-2">
          <div className={cn('flex-1 min-w-0 overflow-hidden whitespace-nowrap flex items-center rounded-lg border px-3 h-10 text-sm', t >= T.quickType[0] - 0.2 && !cleared ? 'border-transparent ring-2 ring-brand' : 'border-slate-200')}>
            {!cleared && text ? <span className="text-slate-900">{text}</span> : <span className="text-slate-300">{tr('quickPlaceholder', { amount: money(599, 0) })}</span>}
          </div>
          <span className={cn('inline-flex items-center gap-2 px-4 h-10 rounded-lg text-sm font-medium text-white', text && !cleared ? 'bg-brand' : 'bg-slate-400')}>
            {parsing && <Loader2 className="h-4 w-4 animate-spin" />}{tr('recognize')}
          </span>
        </div>
      </div>
      </div>

      <div className="inline-block bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
        <p className="text-xs text-slate-400">{tr('expensesTotal', { currency: country.currency })}</p>
        <p className="text-lg font-bold text-slate-900 tabular-nums">{moneyRaw(total)}</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
        {rowP > 0 && (
          <div className="overflow-hidden" style={{ height: 66 * rowP, opacity: rowP, background: `rgba(236,253,245,${0.8 * (1 - seg(t, [T.rowIn[1] + 0.8, T.rowIn[1] + 2]))})` }}>
            <Row r={ADOBE} />
          </div>
        )}
        {ROWS.map(r => <Row key={r.vendor} r={r} />)}
      </div>
    </div>
  )
}

/** Formulář „Přidat výdaj“ s poli, která doplnilo rychlé zadání (přes celé okno appky) */
export function ExpenseModal({ t }: { t: number }) {
  const tr = useTranslations('appDemo')
  const { amount, date, country } = useDemoLocale()
  const inP = easeOut(seg(t, [T.modalIn, T.modalIn + 0.3]))
  const outP = seg(t, [T.save + 0.05, T.save + 0.35])
  if (inP <= 0 || outP >= 1) return null
  const flash = t < T.modalIn + 1.1
  const field = (label: string, value: string) => (
    <div>
      <p className="text-xs font-medium text-slate-600 mb-1">{label}</p>
      <div className={cn('rounded-lg border border-slate-200 px-3 h-9 flex items-center text-sm text-slate-900 transition-colors duration-500', flash ? 'bg-emerald-50' : 'bg-white')}>{value}</div>
    </div>
  )
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/30" style={{ opacity: inP * (1 - outP) }}>
      <div className="bg-white rounded-2xl shadow-2xl w-[420px] p-6 space-y-4" style={{ transform: `translateY(${(1 - inP) * 12}px) scale(${0.98 + 0.02 * inP})` }}>
        <div className="flex items-center justify-between"><h3 className="font-semibold text-slate-800">{tr('addExpense')}</h3><X className="h-4 w-4 text-slate-400" /></div>
        <div className="grid grid-cols-2 gap-3">{field(tr('date'), date(2026, 9, 23))}{field(tr('category'), tr('catSoftware'))}</div>
        {field(tr('vendor'), 'Adobe')}
        {field(tr('note'), tr('adobe'))}
        <div className="grid grid-cols-2 gap-3">{field(tr('amount'), String(amount(899)))}{field(tr('currency'), country.currency)}</div>
        <p className="flex items-center gap-2 text-sm text-slate-600"><span className="h-4 w-4 rounded border border-slate-300" />{tr('vatDeductible')}</p>
        <div className="flex justify-end gap-2 pt-1">
          <span className="px-4 py-2 text-sm text-slate-600">{tr('cancel')}</span>
          <span className={cn('px-4 py-2 text-sm font-medium text-white bg-brand rounded-lg transition-transform', t >= T.save && t < T.save + 0.12 && 'scale-95')}>{t >= T.save ? tr('saving') : tr('save')}</span>
        </div>
      </div>
    </div>
  )
}
