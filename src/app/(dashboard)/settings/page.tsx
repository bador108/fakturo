import { auth } from '@clerk/nextjs/server'
import { Check } from 'lucide-react'
import { createServiceClient } from '@/lib/supabase'
import { SenderProfilesManager } from '@/components/SenderProfilesManager'
import { ItemTemplatesManager } from '@/components/ItemTemplatesManager'
import { ReminderSettings } from '@/components/ReminderSettings'
import { UpgradeButton } from '@/components/UpgradeButton'
import { ManageSubscriptionButton } from '@/components/ManageSubscriptionButton'
import { BankStatementUpload } from '@/components/BankStatementUpload'
import { CursorSettings } from '@/components/CursorSettings'
import { SetPasswordCard } from '@/components/SetPasswordCard'
import { ProUpsell } from '@/components/ProUpsell'
import { PohodaExportButton } from '@/components/PohodaExportButton'
import { FREE_TIER_LIMIT, getEffectivePlan } from '@/lib/stripe'
import { isPaid, isPro } from '@/lib/plan'
import { getSubscriptionSummary } from '@/lib/subscription'
import { SubscriptionSettings } from '@/components/SubscriptionSettings'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsNav } from '@/components/settings/SettingsNav'
import { DEFAULT_REMINDER_DAYS, DEFAULT_REMINDER_TONE, isReminderTone } from '@/lib/reminderConfig'

export default async function SettingsPage() {
  const { userId } = await auth()
  if (!userId) return null

  const db = createServiceClient()
  const [{ data: profiles }, { data: user }] = await Promise.all([
    db.from('sender_profiles').select('*').eq('user_id', userId).order('is_default', { ascending: false }),
    db.from('users').select('plan, email, full_name, invoice_count_this_month, reminder_days, reminder_tone, stripe_subscription_id').eq('id', userId).single(),
  ])

  const plan = getEffectivePlan(user?.plan ?? 'free', user?.email)
  // stav předplatného bereme přímo ze Stripe, ať přepínač obnovení vždy sedí
  const subscription = isPaid(user?.plan) ? await getSubscriptionSummary(user?.stripe_subscription_id) : null
  const canBrand = plan === 'start' || plan === 'pro'
  const pro = isPro(plan)
  const used = user?.invoice_count_this_month ?? 0
  const reminderDays: number[] = user?.reminder_days ?? DEFAULT_REMINDER_DAYS
  const reminderTone = isReminderTone(user?.reminder_tone) ? user?.reminder_tone : DEFAULT_REMINDER_TONE
  // jméno do náhledu upomínky — výchozí profil dodavatele, jinak jméno účtu
  const reminderSender = profiles?.[0]?.name || user?.full_name || 'Vaše jméno'

  const sections = [
    { id: 'predplatne', label: 'Předplatné' },
    { id: 'dodavatel', label: 'Profily dodavatele' },
    { id: 'sablony', label: 'Šablony položek' },
    { id: 'upominky', label: 'Upomínky' },
    { id: 'parovani', label: 'Párování plateb' },
    { id: 'export', label: 'Export dat' },
    { id: 'kurzor', label: 'Kurzor' },
  ]

  return (
    <div className="max-w-page">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">Nastavení</h1>
        <p className="mt-0.5 text-sm text-slate-400">Předplatné, údaje na fakturách a automatizace</p>
      </div>

      {/* Karta pro nastavení hesla (jen u účtů přes Google); když se nevykreslí, obal zmizí. */}
      <div className="mb-8 max-w-6xl empty:hidden"><SetPasswordCard /></div>

      <div className="grid grid-cols-1 gap-12 2xl:grid-cols-[11rem_minmax(0,1fr)]">
        <SettingsNav items={sections} />

        <div className="max-w-6xl divide-y divide-slate-200/70">

          <SettingsSection id="predplatne" title="Plán a předplatné" description="Tvůj plán, obnovení předplatného a faktury za Fakturo.">
            {subscription ? (
              <SubscriptionSettings planName={plan === 'pro' ? 'Pro' : 'Start'} initial={subscription} />
            ) : plan === 'pro' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm text-emerald-700 font-medium"><Check className="h-4 w-4" strokeWidth={2.25} />Pro plán aktivní – neomezené faktury + všechny funkce</p>
                <ManageSubscriptionButton />
              </div>
            ) : plan === 'start' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm text-emerald-700 font-medium"><Check className="h-4 w-4" strokeWidth={2.25} />Start plán aktivní – neomezené faktury</p>
                <ManageSubscriptionButton />
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-600">
                  Free plán · {used} / {FREE_TIER_LIMIT} faktur tento měsíc
                </p>
                <UpgradeButton />
              </div>
            )}
          </SettingsSection>

          <SettingsSection id="dodavatel" title="Profily dodavatele" description="Údaje pro různé firmy nebo živnosti. Vybraný profil se automaticky načte do nové faktury.">
            <SenderProfilesManager userId={userId} profiles={profiles ?? []} canBrand={canBrand} isPro={pro} />
          </SettingsSection>

          <SettingsSection id="sablony" title="Šablony položek" description="Oblíbené položky, které do faktury vložíš jedním kliknutím.">
            {pro ? <ItemTemplatesManager /> : (
              <ProUpsell title="Šablony položek" description="Uložte si oblíbené položky pro rychlé vyplnění faktury — součást Pro plánu." />
            )}
          </SettingsSection>

          <SettingsSection id="upominky" title="Upomínky" description="Fakturo samo pošle klientovi e-mail, když se faktura blíží splatnosti nebo je po ní. Vyber kdy a jakým tónem.">
            {pro ? <ReminderSettings initialDays={reminderDays} initialTone={reminderTone} senderName={reminderSender} /> : (
              <ProUpsell title="Automatické upomínky" description="Fakturo samo pošle klientovi upomínku před i po splatnosti — součást Pro plánu." />
            )}
          </SettingsSection>

          <SettingsSection id="parovani" title="Párování plateb ručně" description="Nahraj výpis z banky a faktury se samy označí jako zaplacené. Funguje se všemi bankami.">
            <BankStatementUpload />
          </SettingsSection>

          <SettingsSection id="export" title="Export dat" description="Tvoje data jsou tvoje. CSV otevřeš v Excelu, faktury v PDF stáhneš u každé faktury zvlášť.">
            <div className="flex flex-wrap gap-2">
              {[
                ['invoices', 'Faktury (CSV)', true],
                ['clients', 'Klienti (CSV)', true],
                ['expenses', 'Výdaje (CSV)', canBrand],
              ].map(([type, label, allowed]) => allowed ? (
                <a
                  key={type as string}
                  href={`/api/export/csv?type=${type}`}
                  className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium px-3.5 py-1.5 rounded-lg transition shadow-sm"
                >
                  {label as string}
                </a>
              ) : null)}
            </div>
            <div className="mt-5 border-t border-slate-100 pt-5">
              {pro ? (
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-2">Podklady pro účetní</p>
                  <PohodaExportButton />
                </div>
              ) : (
                <ProUpsell title="Export do Pohoda XML" description="Měsíční podklady pro účetní v XML pro Pohodu — součást Pro plánu." />
              )}
            </div>
          </SettingsSection>

          <SettingsSection id="kurzor" title="Kurzor" description="Vzhled kurzoru v appce. Platí jen pro tento prohlížeč a zařízení.">
            <CursorSettings />
          </SettingsSection>
        </div>
      </div>
    </div>
  )
}
