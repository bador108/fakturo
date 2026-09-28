import type { ReactNode } from 'react'

// Sekce nastavení ve dvou sloupcích (vzor Stripe / Vercel): vlevo nadpis a vysvětlení,
// vpravo karta s ovládáním. Na mobilu pod sebou.
export function SettingsSection({ id, title, description, children }: { id: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 grid-cols-1 gap-x-10 gap-y-4 py-8 first:pt-0 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <div className="lg:pt-5">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">{title}</h2>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{description}</p>}
      </div>
      <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">{children}</div>
    </section>
  )
}
