import { Upload, FileArchive, Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { T, seg, easeOut } from './timeline'

// Ukázka stránky Převod dat (components/import): export z Fakturoidu → náhled → převedeno.
const ROWS = [
  ['2026-0142', 'Studio Pixel s.r.o.', '12. 9. 2026', '14 520,00 Kč'],
  ['2026-0141', 'Kavárna Mlýnská', '10. 9. 2026', '4 250,00 Kč'],
  ['2026-0140', 'Truhlářství Šťastný', '2. 9. 2026', '2 904,00 Kč'],
  ['2026-0139', 'Acme GmbH', '28. 8. 2026', '800,00 €'],
] as const
const STEPS = [
  'Faktury → Export → formát ISDOC. Stáhne se ZIP se všemi fakturami.',
  'Klienty převedeme rovnou z faktur.',
  'ZIP nahraj sem, nic nerozbaluj.',
]

export function ImportPage({ t }: { t: number }) {
  const reading = t >= T.importRead[0] && t < T.importRead[1]
  const cardIn = easeOut(seg(t, [T.importRead[1], T.importRead[1] + 0.4]))
  const converting = t >= T.importConvert && t < T.importDone
  const done = t >= T.importDone
  const doneIn = easeOut(seg(t, [T.importDone, T.importDone + 0.4]))
  const count = Math.round(42 * seg(t, T.importProgress))

  return (
    <div className="max-w-[824px]">
      <p className="text-2xl font-semibold text-slate-900">Převod dat</p>
      <p className="mt-1 text-sm text-slate-500">Přenes si faktury a klienty z Fakturoidu, iDokladu, Money S3 nebo z tabulky.</p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_236px] gap-5 items-start">
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-white px-6 py-7 text-center">
            <Upload className="h-6 w-6 text-slate-400" strokeWidth={1.75} />
            <p className="mt-2.5 text-[15px] font-medium text-slate-900">{reading ? 'Čtu soubory…' : 'Přetáhni sem soubory z exportu'}</p>
            <p className="mt-1 text-sm text-slate-500">ZIP, ISDOC, ISDOCX nebo CSV · poznáme sami, co v nich je</p>
            <span data-pick className={cn('mt-4 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-transform', t >= T.importPick && t < T.importPick + 0.12 && 'scale-95')}>Vybrat soubory</span>
          </div>

          {cardIn > 0 && !done && (
            <div className="rounded-2xl border border-slate-100 bg-white shadow-sm" style={{ opacity: cardIn, transform: `translateY(${(1 - cardIn) * 8}px)` }}>
              <div className="flex items-start gap-3 p-4">
                <FileArchive className="mt-0.5 h-5 w-5 text-slate-400" strokeWidth={1.75} />
                <div>
                  <p className="text-[15px] font-semibold text-slate-900">42 faktur z ISDOC</p>
                  <p className="mt-0.5 text-sm text-slate-500">17 odběratelů · i s položkami a DPH</p>
                </div>
              </div>
              <div className="divide-y divide-slate-50 border-y border-slate-100">
                {ROWS.map(([num, client, date, total]) => (
                  <div key={num} className="flex items-center gap-3 px-4 py-2 text-sm">
                    <span className="w-24 font-medium tabular-nums text-slate-700">{num}</span>
                    <span className="min-w-0 flex-1 truncate text-slate-600">{client}</span>
                    <span className="w-24 text-right text-slate-400">{date}</span>
                    <span className="w-28 text-right font-medium tabular-nums text-slate-800">{total}</span>
                  </div>
                ))}
              </div>
              <div className="p-4">
                <span data-convert className={cn('inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white transition-transform', t >= T.importConvert && t < T.importConvert + 0.12 && 'scale-95', converting && 'opacity-70')}>
                  {converting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {converting ? `Převádím… ${count} z 42` : 'Převést 42 faktur'}
                </span>
              </div>
            </div>
          )}

          {done && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4" style={{ opacity: doneIn, transform: `translateY(${(1 - doneIn) * 8}px)` }}>
              <Check className="mt-0.5 h-5 w-5 text-emerald-700" strokeWidth={2.25} />
              <div className="text-sm">
                <p className="text-[15px] font-semibold text-slate-900">Převedeno 42 faktur · 17 nových klientů</p>
                <p className="mt-1 text-slate-600">Staré faktury jsou označené jako zaplacené, upomínky na ně nepůjdou.</p>
                <p className="mt-2 flex gap-4 font-medium text-slate-900"><span className="underline underline-offset-2">Faktury</span><span className="underline underline-offset-2">Klienti</span></p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Odkud přecházíš</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-brand px-2.5 py-1 text-white">Fakturoid</span>
            <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-600">iDoklad</span>
            <span className="rounded-full border border-slate-200 px-2.5 py-1 text-slate-600">Money S3</span>
          </div>
          <ol className="mt-3 space-y-2">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-2 text-xs leading-relaxed text-slate-600">
                <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">{i + 1}</span>{s}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
