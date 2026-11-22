import { auth } from '@clerk/nextjs/server'
import { getLocale, getTranslations } from 'next-intl/server'
import { Check } from 'lucide-react'
import { getUserRegion } from '@/lib/userCountry'
import { CountrySettings } from '@/components/settings/CountrySettings'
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
import { AccountingExport } from '@/components/AccountingExport'
import { AccountantLink } from '@/components/AccountantLink'
import { exportFormatsFor } from '@/lib/exportFormats'
import { Link } from '@/i18n/navigation'
import { isAdmin, isAppOwner } from '@/lib/stripe'
import { SendRemindersButton } from '@/components/SendRemindersButton'
import { CouponsPanel } from '@/components/CouponsPanel'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid, isPro, invoicedClients, FREE_CLIENT_LIMIT } from '@/lib/plan'
import { getSubscriptionSummary } from '@/lib/subscription'
import { SubscriptionSettings } from '@/components/SubscriptionSettings'
import { SettingsSection } from '@/components/settings/SettingsSection'
import { SettingsNav } from '@/components/settings/SettingsNav'
import { DEFAULT_REMINDER_DAYS, DEFAULT_REMINDER_TONE, isReminderTone } from '@/lib/reminderConfig'

export default async function SettingsPage() {
  const { userId } = await auth()
  if (!userId) return null

  const t = await getTranslations('settingsPage')
  const locale = await getLocale()
  const { country } = await getUserRegion(userId)
  const db = createServiceClient()
  const [{ data: profiles }, { data: user }, { data: accountant }] = await Promise.all([
    db.from('sender_profiles').select('*').eq('user_id', userId).order('is_default', { ascending: false }),
    db.from('users').select('plan, email, full_name, reminder_days, reminder_tone, stripe_subscription_id').eq('id', userId).single(),
    // zvlášť, ať Nastavení fungují i před migrací 14 (sloupec accountant_token)
    db.from('users').select('accountant_token').eq('id', userId).maybeSingle(),
  ])
  const accountantToken: string | null = accountant?.accountant_token ?? null

  const plan = getEffectivePlan(user?.plan ?? 'free', user?.email)
  // stav předplatného bereme přímo ze Stripe, ať přepínač obnovení vždy sedí
  const subscription = isPaid(user?.plan) ? await getSubscriptionSummary(user?.stripe_subscription_id) : null
  const canBrand = plan === 'start' || plan === 'pro'
  const pro = isPro(plan)
  const used = plan === 'free' ? (await invoicedClients(userId)).size : 0
  const reminderDays: number[] = user?.reminder_days ?? DEFAULT_REMINDER_DAYS
  const reminderTone = isReminderTone(user?.reminder_tone) ? user?.reminder_tone : DEFAULT_REMINDER_TONE
  // jméno do náhledu upomínky — výchozí profil dodavatele, jinak jméno účtu
  const reminderSender = profiles?.[0]?.name || user?.full_name || t('yourName')

  // Nástroje správy (hromadné upomínky, slevové kupony) — jen admin / vlastník, jako dřív ve Zprávách.
  const admin = isAdmin(user?.email)
  const owner = isAppOwner(user?.email)

  const sections = [
    { id: 'predplatne', label: t('navSubscription') },
    { id: 'zeme', label: t('navCountry') },
    { id: 'dodavatel', label: t('navProfiles') },
    { id: 'sablony', label: t('navTemplates') },
    { id: 'upominky', label: t('navReminders') },
    { id: 'parovani', label: t('navMatching') },
    { id: 'export', label: t('navExport') },
    { id: 'kurzor', label: t('navCursor') },
    ...(admin ? [{ id: 'sprava', label: t('navAdmin') }] : []),
  ]

  return (
    <div className="max-w-page">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
        <p className="mt-0.5 text-sm text-slate-400">{t('subtitle')}</p>
        {admin && <Link href="/settings/ai" className="mt-3 inline-block text-sm font-medium text-emerald-700">Připojení Faktíka a kontrola AI</Link>}
      </div>

      {/* Karta pro nastavení hesla (jen u účtů přes Google); když se nevykreslí, obal zmizí. */}
      <div className="mb-8 max-w-6xl empty:hidden"><SetPasswordCard /></div>

      <div className="grid grid-cols-1 gap-12 2xl:grid-cols-[11rem_minmax(0,1fr)]">
        <SettingsNav items={sections} ariaLabel={t('navAria')} />

        {/* 2xl:pb — místo pod obsahem, ať i poslední sekce (Kurzor) dojede po kliknutí v navigaci nahoru */}
        <div className="max-w-6xl divide-y divide-slate-200/70 2xl:pb-[55vh]">

          <SettingsSection id="predplatne" title={t('planTitle')} description={t('planText')}>
            {subscription ? (
              <SubscriptionSettings planName={plan === 'pro' ? 'Pro' : 'Start'} initial={subscription} />
            ) : plan === 'pro' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm text-emerald-700 font-medium"><Check className="h-4 w-4" strokeWidth={2.25} />{t('proActive')}</p>
                <ManageSubscriptionButton />
              </div>
            ) : plan === 'start' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-sm text-emerald-700 font-medium"><Check className="h-4 w-4" strokeWidth={2.25} />{t('startActive')}</p>
                <ManageSubscriptionButton />
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-zinc-600">
                  {t('freeUsage', { used, limit: FREE_CLIENT_LIMIT })}
                </p>
                <UpgradeButton />
              </div>
            )}
          </SettingsSection>

          <SettingsSection id="zeme" title={t('countryTitle')} description={t('countryText')}>
            <CountrySettings />
          </SettingsSection>

          <SettingsSection id="dodavatel" title={t('profilesTitle')} description={t('profilesText')}>
            <SenderProfilesManager userId={userId} profiles={profiles ?? []} canBrand={canBrand} canLogo={canBrand} isPro={pro} />
          </SettingsSection>

          <SettingsSection id="sablony" title={t('templatesTitle')} description={t('templatesText')}>
            {pro ? <ItemTemplatesManager /> : (
              <ProUpsell title={t('templatesTitle')} description={t('templatesUpsell')} />
            )}
          </SettingsSection>

          <SettingsSection id="upominky" title={t('remindersTitle')} description={t('remindersText')}>
            {pro ? <ReminderSettings initialDays={reminderDays} initialTone={reminderTone} senderName={reminderSender} /> : (
              <ProUpsell title={t('remindersUpsellTitle')} description={t('remindersUpsell')} />
            )}
          </SettingsSection>

          <SettingsSection id="parovani" title={t('matchingTitle')} description={t('matchingText')}>
            <BankStatementUpload />
          </SettingsSection>

          <SettingsSection id="export" title={t('exportTitle')} description={t('exportText')}>
            <div className="flex flex-wrap gap-2">
              {[
                ['invoices', t('exportInvoices'), true],
                ['clients', t('exportClients'), true],
                ['expenses', t('exportExpenses'), canBrand],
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
              {canBrand ? (
                <div>
                  <p className="text-xs font-medium text-slate-600 mb-2">{t('accountant')}</p>
                  <AccountingExport formats={exportFormatsFor(country.code)} yearLabel={t('exportYear')} />
                  <p className="mt-2 text-xs text-slate-400">{t(country.code === 'CZ' ? 'accountingHintCz' : 'accountingHintIntl')}</p>
                  <AccountantLink
                    initialToken={accountantToken}
                    baseUrl={`${process.env.NEXT_PUBLIC_APP_URL ?? 'https://fakturo.online'}${locale === 'cs' ? '' : `/${locale}`}`}
                    labels={{
                      title: t('accountantLinkTitle'), text: t('accountantLinkText'), create: t('accountantLinkCreate'),
                      renew: t('accountantLinkRenew'), revoke: t('accountantLinkRevoke'), copy: t('accountantLinkCopy'), copied: t('accountantLinkCopied'), copyTitle: t('accountantLinkCopyTitle'),
                      revokeTitle: t('accountantLinkRevokeTitle'), revokeText: t('accountantLinkRevokeText'), keep: t('accountantLinkKeep'),
                      renewTitle: t('accountantLinkRenewTitle'), renewText: t('accountantLinkRenewText'),
                    }}
                  />
                </div>
              ) : (
                <ProUpsell title={t('accountingTitle')} description={t('accountingUpsell')} minPlan="start" />
              )}
            </div>
          </SettingsSection>

          <SettingsSection id="kurzor" title={t('cursorTitle')} description={t('cursorText')}>
            <CursorSettings />
          </SettingsSection>

          {admin && (
            <SettingsSection id="sprava" title={t('adminTitle')} description={t('adminText')}>
              <SendRemindersButton />
              {owner && (
                <div className="mt-6 border-t border-slate-100 pt-6">
                  <CouponsPanel />
                </div>
              )}
            </SettingsSection>
          )}
        </div>
      </div>
    </div>
  )
}
