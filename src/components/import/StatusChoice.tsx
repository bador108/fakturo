'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'

// Stav importovaných faktur, u kterých export neříká, jestli jsou zaplacené. Výchozí „zaplacené“ —
// jinak by se staré faktury ukázaly po splatnosti a mohly by na ně odejít automatické upomínky.
export function StatusChoice({ value, onChange, count }: { value: 'paid' | 'sent'; onChange: (v: 'paid' | 'sent') => void; count: number }) {
  // Každá karta má vlastní skupinu přepínačů, jinak by se volby mezi kartami přepínaly navzájem.
  const group = useId()
  const options = [
    { id: 'paid' as const, title: 'Jako zaplacené', text: 'Nebudou se hlásit po splatnosti a nepůjdou na ně upomínky.' },
    { id: 'sent' as const, title: 'Jako nezaplacené', text: 'Po splatnosti se ukážou v přehledu a v Pro plánu na ně můžou odejít upomínky.' },
  ]
  return (
    <fieldset>
      <legend className="text-sm text-slate-600">U {count} {count === 1 ? 'faktury' : 'faktur'} export neříká, jestli jsou zaplacené. Převést je:</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map(o => (
          <label
            key={o.id}
            className={cn(
              'cursor-pointer rounded-xl border p-3 transition',
              value === o.id ? 'border-brand bg-brand-soft/60' : 'border-slate-200 hover:border-slate-300',
            )}
          >
            <input type="radio" name={group} className="sr-only" checked={value === o.id} onChange={() => onChange(o.id)} />
            <span className="block text-sm font-medium text-slate-900">{o.title}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{o.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
