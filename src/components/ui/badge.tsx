import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import type { InvoiceStatus } from '@/types'

const statusClasses: Record<InvoiceStatus, string> = {
  draft: 'bg-slate-100 text-slate-500',
  sent: 'bg-blue-50 text-blue-600',
  paid: 'bg-emerald-50 text-emerald-600',
  overdue: 'bg-red-50 text-red-600',
  cancelled: 'bg-red-50 text-red-500',
}

const today = () => new Date().toISOString().slice(0, 10)

// `labels` přepíše popisky — veřejná faktura je ukazuje v jazyce dokladu, ne stránky.
export function StatusBadge({ status, dueDate, labels }: { status: InvoiceStatus; dueDate?: string; labels?: Record<InvoiceStatus, string> }) {
  const t = useTranslations('common.status')
  const shown: InvoiceStatus = status === 'sent' && dueDate && dueDate < today() ? 'overdue' : status
  return (
    <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium', statusClasses[shown])}>
      {labels?.[shown] ?? t(shown)}
    </span>
  )
}
