import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/Sidebar'
import { AppClerkProvider } from '@/components/auth/AppClerkProvider'
import { SupportButton } from '@/components/SupportButton'
import { TopbarAccount } from '@/components/TopbarAccount'
import { createServiceClient } from '@/lib/supabase'
import { isAdmin, getEffectivePlan } from '@/lib/stripe'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  // Auto-create user in Supabase if they don't exist yet
  const db = createServiceClient()
  const { data: existing } = await db.from('users').select('id, email, plan').eq('id', userId).single()
  let email = existing?.email
  if (!existing) {
    const clerkUser = await currentUser()
    email = clerkUser?.emailAddresses[0]?.emailAddress ?? ''
    await db.from('users').insert({
      id: userId,
      email,
      full_name: [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ') || null,
    })
  }

  const plan = getEffectivePlan(existing?.plan ?? 'free', email)
  const planLabel = plan === 'pro' ? 'Pro plán' : plan === 'start' ? 'Start plán' : 'Free plán'

  return (
    <AppClerkProvider>
    <div className="flex h-dvh md:overflow-hidden bg-paper">
      <Sidebar isOwner={isAdmin(email)} planLabel={planLabel} mobileActions={<TopbarAccount planLabel={planLabel} compact />} />
      <main className="flex-1 pt-20 px-4 pb-6 md:pt-10 md:px-10 md:pb-10 overflow-auto">
        <div className="hidden md:flex justify-end mb-6">
          <TopbarAccount planLabel={planLabel} />
        </div>
        {children}
      </main>
      <SupportButton />
    </div>
    </AppClerkProvider>
  )
}
