import { useTranslations } from 'next-intl'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

// Stavy seznamů: načítání (skeleton ve tvaru řádků), chyba s možností zkusit znovu.

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton', className)} />
}

// Šířky se střídají, ať skeleton nevypadá jako tabulka stejných pruhů.
const WIDTHS = [['w-2/5', 'w-3/5'], ['w-1/3', 'w-1/2'], ['w-1/2', 'w-2/5'], ['w-1/4', 'w-1/2'], ['w-2/5', 'w-1/3']]

export function ListSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" className={cn('divide-y divide-slate-50', className)}>
      {Array.from({ length: rows }, (_, i) => {
        const [a, b] = WIDTHS[i % WIDTHS.length]
        return (
          <div key={i} className="flex items-center gap-3 px-4 md:px-6 py-4">
            <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className={cn('h-3.5 max-w-[240px]', a)} />
              <Skeleton className={cn('h-3 max-w-[320px]', b)} />
            </div>
            <Skeleton className="h-3.5 w-16 shrink-0" />
          </div>
        )
      })}
      <span className="sr-only"><LoadingText /></span>
    </div>
  )
}

function LoadingText() {
  return <>{useTranslations('common')('loading')}</>
}

export function ErrorState({ title, onRetry }: { title: string; onRetry?: () => void }) {
  const t = useTranslations('common')
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-16 text-center">
      <AlertTriangle className="mb-3 h-8 w-8 text-slate-300" strokeWidth={1.75} />
      <p className="text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{t('checkConnection')}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
        >
          {t('retry')}
        </button>
      )}
    </div>
  )
}
