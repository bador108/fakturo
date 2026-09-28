'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

// Krátký návod, jak data z předchozí aplikace vyexportovat. Cesty v menu podle nápovědy jednotlivých aplikací.
const SOURCES = [
  {
    id: 'fakturoid',
    label: 'Fakturoid',
    steps: [
      'Faktury → Export → zvol období a formát ISDOC. Stáhne se ZIP se všemi fakturami.',
      'Klienty převedeme rovnou z faktur. Kdo nemá fakturu, toho přidáš exportem kontaktů do CSV.',
      'ZIP (případně i CSV) nahraj sem, nic nerozbaluj.',
    ],
  },
  {
    id: 'idoklad',
    label: 'iDoklad',
    steps: [
      'Adresář → Kontakty → Export → CSV. Tím převedeš všechny klienty.',
      'Seznam vydaných faktur vyexportuj do CSV. Převedou se s jednou souhrnnou položkou.',
      'Chceš faktury i s položkami? Pokud iDoklad u faktury nabízí stažení ISDOC, nahraj ho sem.',
    ],
  },
  {
    id: 'money',
    label: 'Money S3',
    steps: [
      'Faktury vydané → označ faktury → ISDOC export. Vzniknou soubory .isdoc nebo .isdocx.',
      'Klienty převedeme z faktur automaticky.',
      'Všechny soubory nahraj sem najednou, klidně i zabalené v ZIPu.',
    ],
  },
  {
    id: 'other',
    label: 'Jiná aplikace',
    steps: [
      'Většina českých aplikací (třeba Pohoda) umí export faktur do ISDOC — ten převedeme celý i s položkami.',
      'Z Excelu nebo tabulky ulož klienty či faktury jako CSV, sloupce spolu přiřadíme.',
      'Když nic z toho nejde, pošli nám export níže a převedeme ho za tebe.',
    ],
  },
]

export function SourceGuide() {
  const [active, setActive] = useState(SOURCES[0].id)
  const source = SOURCES.find(s => s.id === active)!
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Odkud přecházíš</p>
      <div role="tablist" className="mt-3 flex flex-wrap gap-1.5">
        {SOURCES.map(s => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={s.id === active}
            onClick={() => setActive(s.id)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-sm transition',
              s.id === active ? 'bg-brand text-white' : 'border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <ol className="mt-4 space-y-2.5">
        {source.steps.map((step, i) => (
          <li key={step} className="flex gap-3 text-sm leading-relaxed text-slate-600">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-500">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  )
}
