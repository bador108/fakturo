import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Dashboard na mobilu: místo přetahovací mřížky jednoduchý sloupec ve stejném pořadí jako na počítači.
// Statistiky ve dvou sloupcích (první, obvykle příjmy, přes celou šířku jako hlavní číslo),
// grafy a seznamy pod sebou na celou šířku s vlastní výškou.
export function MobileWidgetList({ ids, titleOf, renderBody }: {
  ids: string[]
  titleOf: (id: string) => string
  renderBody: (id: string) => ReactNode
}) {
  const stats = ids.filter(id => id.startsWith('stat-'))
  const rest = ids.filter(id => !id.startsWith('stat-'))

  return (
    <div className="stagger space-y-4">
      {stats.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {stats.map((id, i) => (
            <div key={id} className={cn('rounded-2xl border border-slate-100 bg-white p-4 shadow-sm', i === 0 && 'col-span-2')}>
              <p className="text-xs font-medium text-slate-500">{titleOf(id)}</p>
              <div className="mt-1.5">{renderBody(id)}</div>
            </div>
          ))}
        </div>
      )}
      {rest.map(id => (
        <section key={id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <h3 className="px-4 pb-2 pt-3.5 text-sm font-semibold text-slate-800">{titleOf(id)}</h3>
          <div className="overflow-x-auto px-4 pb-4">{renderBody(id)}</div>
        </section>
      ))}
    </div>
  )
}
