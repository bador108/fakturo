'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

// Boční navigace po sekcích nastavení na širokých monitorech. Zvýrazní sekci, která je právě vidět.
export function SettingsNav({ items, ariaLabel }: { items: { id: string; label: string }[]; ariaLabel: string }) {
  const [active, setActive] = useState(items[0]?.id)

  useEffect(() => {
    const sections = items.map(i => document.getElementById(i.id)).filter((el): el is HTMLElement => !!el)
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-15% 0px -70% 0px' },
    )
    sections.forEach(s => observer.observe(s))
    return () => observer.disconnect()
  }, [items])

  return (
    <nav aria-label={ariaLabel} className="sticky top-6 hidden self-start 2xl:block">
      <ul className="space-y-0.5 border-l border-slate-200">
        {items.map(item => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={cn(
                '-ml-px block border-l py-1.5 pl-4 text-sm transition-colors',
                active === item.id ? 'border-slate-900 font-medium text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-900',
              )}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
