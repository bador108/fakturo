import { useTranslations } from 'next-intl'
import { Plus, RefreshCw, ToggleLeft, ToggleRight, Trash2, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ReminderTonePicker } from '@/components/ReminderTonePicker'
import { REMINDER_DAY_OPTIONS } from '@/lib/reminderConfig'
import { useReminderLabels } from '@/components/reminders/useReminderLabels'
import { T, seg, easeInOut } from './timeline'
import { useDemoLocale } from '../demo/useDemoLocale'

type Ymd = [number, number, number]
export const TEMPLATES: { name: 'tplWeb' | 'tplHosting' | 'tplLicense'; client: 'customerName' | 'payer3' | 'c0'; freq: 'monthlyFreq' | 'quarterly' | 'yearly'; next: Ymd; paused?: boolean }[] = [
  { name: 'tplWeb', client: 'customerName', freq: 'monthlyFreq', next: [2026, 10, 1] },
  { name: 'tplHosting', client: 'payer3', freq: 'quarterly', next: [2026, 10, 1] },
  { name: 'tplLicense', client: 'c0', freq: 'yearly', next: [2027, 1, 15], paused: true },
]

export function RecurringPage({ t }: { t: number }) {
  const tr = useTranslations('appDemo')
  const td = useTranslations('demo')
  const { date } = useDemoLocale()
  const clientName = (k: string) => k === 'c0' ? (tr.raw('clientNames') as string[])[0] : td(k as 'customerName')
  return (
    <div className="space-y-5 max-w-[824px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-semibold text-slate-900">{tr('recurringTitle')}</p>
          <p className="text-sm text-slate-400 mt-0.5">{tr('recurringSub')}</p>
        </div>
        <span className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium"><Plus className="h-4 w-4" />{tr('newTemplate')}</span>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
        {TEMPLATES.map(r => {
          const on = !r.paused || t >= T.toggleOn
          return (
            <div key={r.name} className="flex items-center gap-3 px-6 py-4">
              <div className={cn('h-9 w-9 rounded-xl flex items-center justify-center', on ? 'bg-brand-soft' : 'bg-slate-100')}><RefreshCw className={cn('h-4 w-4', on ? 'text-slate-600' : 'text-slate-300')} /></div>
              <div className="flex-1 min-w-0">
                <p className={cn('font-medium text-sm', on ? 'text-slate-800' : 'text-slate-400')}>{tr(r.name)}</p>
                <p className="text-xs text-slate-400 mt-0.5">{clientName(r.client)} · {tr(r.freq)} · {tr('next', { date: date(...r.next) })}</p>
              </div>
              <span className={cn('text-xs px-2.5 py-1 rounded-full font-medium', on ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400')}>{on ? tr('active') : tr('paused')}</span>
              <span data-toggle={r.name}>{on ? <ToggleRight className="h-5 w-5 text-brand" /> : <ToggleLeft className="h-5 w-5 text-slate-400" />}</span>
              <Trash2 className="h-4 w-4 text-slate-300" />
            </div>
          )
        })}
      </div>
    </div>
  )
}

// o kolik se Nastavení posune dolů, aby byla karta Upomínky v záběru
export const SETTINGS_SCROLL = 350

// Sekce nastavení jako v appce (SettingsSection): vlevo nadpis a popis, vpravo karta. Okno ukázky je
// vždy široké, proto bez responzivních tříd.
function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-[13rem_minmax(0,1fr)] gap-x-8 py-6 first:pt-0">
      <div className="pt-5">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">{title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{desc}</p>
      </div>
      <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">{children}</div>
    </section>
  )
}

export function RemindersPage({ t }: { t: number }) {
  const tr = useTranslations('appDemo')
  const td = useTranslations('demo')
  const { date } = useDemoLocale()
  const { dayOptionLabel } = useReminderLabels()
  const scroll = easeInOut(seg(t, T.settingsScroll)) * SETTINGS_SCROLL
  const tone = t >= T.toneFormal ? 'formalni' : 'pratelsky'
  const days = t >= T.checkDay ? [3, -3, -7, -14, -30] : [3, -3, -7, -14]
  const saved = t >= T.saveReminders + 0.3
  return (
    <div className="max-w-[824px]" style={{ transform: `translateY(${-scroll}px)` }}>
      <p className="text-2xl font-semibold text-slate-900">{tr('settings')}</p>
      <p className="text-sm text-slate-400 mt-0.5">{tr('settingsSub')}</p>
      <div className="mt-7 divide-y divide-slate-200/70">
        <Section title={tr('planSection')} desc={tr('planSectionText')}>
          <p className="text-sm text-slate-600"><span className="font-medium text-slate-900">{tr('plan')}</span> · {tr('planMonthly')}</p>
          <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-4">
            <div><p className="text-sm font-medium text-slate-900">{tr('autoRenew')}</p><p className="text-xs text-slate-500 mt-1">{tr('autoRenewText', { date: date(2026, 10, 24) })}</p></div>
            <span className="relative h-6 w-11 shrink-0 rounded-full bg-brand"><i className="absolute top-0.5 left-[22px] h-5 w-5 rounded-full bg-white shadow" /></span>
          </div>
        </Section>
        <Section title={tr('remindersSection')} desc={tr('remindersText')}>
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">{tr('tone')}</p>
              <ReminderTonePicker value={tone} onChange={() => {}} senderName={td('supplierName')} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 mb-1">{tr('when')}</p>
              <div className="grid grid-cols-2 gap-x-6">
                {REMINDER_DAY_OPTIONS.map(d => (
                  <div key={d} data-day={d} className="flex items-center gap-3 px-2 h-9 rounded-lg">
                    <span className={cn('h-4 w-4 rounded border flex items-center justify-center', days.includes(d) ? 'bg-brand border-brand' : 'border-slate-300')}>{days.includes(d) && <Check className="h-3 w-3 text-white" />}</span>
                    <span className="text-sm text-slate-700">{dayOptionLabel(d)}</span>
                    {d < 0 && <span className="text-xs text-red-500 ml-auto">{tr('afterDue')}</span>}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span data-save className={cn('inline-flex items-center px-4 py-2 rounded-lg bg-brand text-white text-sm font-medium transition-transform', t >= T.saveReminders && t < T.saveReminders + 0.12 && 'scale-95')}>{tr('saveSettings')}</span>
              {saved && <span className="text-sm text-emerald-600 flex items-center gap-1"><Check className="h-3.5 w-3.5" />{tr('saved')}</span>}
            </div>
          </div>
        </Section>
      </div>
    </div>
  )
}
