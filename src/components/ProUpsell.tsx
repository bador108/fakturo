import { useTranslations } from 'next-intl'
import { Crown } from 'lucide-react'
import { Link } from '@/i18n/navigation'

interface Props {
  title: string
  description: string
  minPlan?: 'start' | 'pro'
}

// Zámek na placené funkce — konzistentní vzhled napříč appkou (Nastavení, /recurring,
// /expenses, dashboard, atd). minPlan řídí jen text tlačítka, odkaz je vždy na ceník. Jedna akcentní barva pro oba plány.
export function ProUpsell({ title, description, minPlan = 'pro' }: Props) {
  const t = useTranslations('common')
  return (
    <div className="flex flex-col items-center text-center py-10 px-6 bg-brand-soft/60 rounded-xl border border-slate-100">
      <div className="h-10 w-10 bg-brand-soft rounded-xl flex items-center justify-center mb-3">
        <Crown className="h-5 w-5 text-brand" />
      </div>
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <p className="text-xs text-slate-400 mt-1 max-w-xs">{description}</p>
      <Link
        href="/cenik"
        className="mt-4 inline-flex items-center gap-1.5 bg-brand hover:bg-brand-dark text-white text-xs font-medium px-4 py-2 rounded-lg transition"
      >
        {minPlan === 'start' ? t('upgradeStart') : t('upgradePro')}
      </Link>
    </div>
  )
}
