import { useTranslations } from 'next-intl'
import { History } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { getCountry } from '@/lib/countries'

export interface InvoiceEvent {
  action: string
  detail: { by?: string; correctionOf?: string; ddppFor?: string; copyOf?: string; source?: string } | null
  created_at: string
}

const KNOWN = ['created', 'updated', 'issued', 'paid', 'unpaid', 'cancelled', 'correction', 'ddpp', 'converted']

/** Historie dokladu (server komponenta) — kdo s dokladem co dělal, pro kontrolu a audit. */
export function InvoiceHistory({ events, country }: { events: InvoiceEvent[]; country: string | null }) {
  const t = useTranslations('invoiceDetail')
  if (!events.length) return null
  const locale = getCountry(country).formatLocale

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900 mb-3">
        <History className="h-4 w-4 text-slate-400" />
        {t('historyTitle')}
      </h2>
      <ol className="space-y-2">
        {events.map((e, i) => {
          const ref = e.detail?.by ?? e.detail?.correctionOf ?? e.detail?.ddppFor ?? e.detail?.copyOf ?? ''
          const action = KNOWN.includes(e.action) ? e.action : 'updated'
          return (
            <li key={i} className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-slate-700">
                {t(`history.${action}` as 'history.created', { ref })}
                {e.detail?.source === 'bank' && <span className="text-slate-400"> · {t('history.fromBank')}</span>}
              </span>
              <span className="shrink-0 text-xs text-slate-400">{formatDate(e.created_at.slice(0, 10), locale)}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
