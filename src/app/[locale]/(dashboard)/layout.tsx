import { Suspense } from 'react'
import type { Metadata } from 'next'
import { auth, currentUser } from '@clerk/nextjs/server'
import { getLocale, getTranslations } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'
import { IntlScope } from '@/components/i18n/IntlScope'
import { APP_NAMESPACES } from '@/i18n/scopes'
import { Sidebar } from '@/components/Sidebar'
import { AppClerkProvider } from '@/components/auth/AppClerkProvider'
import { TopbarAccount } from '@/components/TopbarAccount'
import { createServiceClient } from '@/lib/supabase'
import { isAdmin, getEffectivePlan } from '@/lib/stripe'
import { insertUser, regionForNewUser } from '@/lib/ensureUser'
import { AppCountryProvider } from '@/components/i18n/AppCountry'
import { PwaRouteLoading } from '@/components/pwa/PwaLaunchScreen'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PwaRouteLoading />}>
      <DashboardAccountLayout>{children}</DashboardAccountLayout>
    </Suspense>
  )
}

async function DashboardAccountLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  const locale = await getLocale()
  if (!userId) return redirect({ href: '/sign-in', locale })
  const t = await getTranslations('sidebar')

  // Auto-create user in Supabase if they don't exist yet
  const db = createServiceClient()
  const { data: existing } = await db.from('users').select('*').eq('id', userId).single()
  let email = existing?.email
  if (!existing) {
    const clerkUser = await currentUser()
    email = clerkUser?.emailAddresses[0]?.emailAddress ?? ''
    await insertUser({
      id: userId,
      email: email ?? '',
      full_name: [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ') || null,
    })
  }
  // Nový účet právě dostal zemi z cookie výběru země
  const country = existing ? (existing as { country?: string }).country ?? null : (await regionForNewUser()).country

  const plan = getEffectivePlan(existing?.plan ?? 'free', email)
  const planLabel = t(plan === 'pro' ? 'planPro' : plan === 'start' ? 'planStart' : 'planFree')

  return (
    <IntlScope namespaces={APP_NAMESPACES}>
    <AppCountryProvider country={country}>
    <AppClerkProvider>
    <div className="flex h-dvh md:overflow-hidden bg-paper">
      <Sidebar isOwner={isAdmin(email)} planLabel={planLabel} mobileActions={<TopbarAccount planLabel={planLabel} compact />} />
      <main className="flex-1 pt-20 px-4 pb-6 md:pt-10 md:px-10 md:pb-10 overflow-auto">
        <div className="hidden md:flex justify-end mb-6">
          <TopbarAccount planLabel={planLabel} />
        </div>
        {children}
      </main>
    </div>
    </AppClerkProvider>
    </AppCountryProvider>
    </IntlScope>
  )
}
