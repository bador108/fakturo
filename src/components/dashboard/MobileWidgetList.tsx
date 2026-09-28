import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// Dashboard na mobilu: místo přetahovací mřížky jednoduchý sloupec v pořadí, které si uživatel nastavil.
// Statistiky jdoucí po sobě se skládají po dvou; při lichém počtu je první přes celou šířku
// (hlavní číslo), aby nezůstalo prázdné místo. Grafy a seznamy pod sebou na celou šířku.
export function MobileWidgetList({ ids, titleOf, renderBody }: {
  ids: string[]
  titleOf: (id: string) => string
  renderBody: (id: string) => ReactNode
}) {
  const blocks: (string | string[])[] = []
  for (const id of ids) {
    const last = blocks[blocks.length - 1]
    if (!id.startsWith('stat-')) blocks.push(id)
    else if (Array.isArray(last)) last.push(id)
    else blocks.push([id])
  }

  return (
    <div className="stagger space-y-4">
      {blocks.map(block => Array.isArray(block) ? (
        <div key={block[0]} className="grid grid-cols-2 gap-3">
          {block.map((id, i) => (
            <div key={id} className={cn('rounded-2xl border border-slate-100 bg-white p-4 shadow-sm', i === 0 && block.length % 2 === 1 && 'col-span-2')}>
              <p className="text-xs font-medium text-slate-500">{titleOf(id)}</p>
              <div className="mt-1.5">{renderBody(id)}</div>
            </div>
          ))}
        </div>
      ) : (
        <section key={block} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <h3 className="px-4 pb-2 pt-3.5 text-sm font-semibold text-slate-800">{titleOf(block)}</h3>
          <div className="overflow-x-auto px-4 pb-4">{renderBody(block)}</div>
        </section>
      ))}
    </div>
  )
}
