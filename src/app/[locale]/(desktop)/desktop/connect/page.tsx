import { auth, currentUser } from '@clerk/nextjs/server'
import { getLocale } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'
import { authReturnHref, safeAuthReturnTo } from '@/lib/auth/return-to'
import { DesktopConnect } from '@/components/desktop/DesktopConnect'

export const dynamic = 'force-dynamic'

export default async function DesktopConnectPage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ state?: string; key?: string }> }) {
  const searchParams = await searchParamsPromise
  const locale = await getLocale()
  const { userId } = await auth()
  const target = safeAuthReturnTo(`/desktop/connect?state=${searchParams.state}&key=${searchParams.key}`)
  if (!userId) return redirect({ href: authReturnHref('/sign-in', target), locale })
  const user = await currentUser()
  return <DesktopConnect state={searchParams.state ?? ''} publicKey={searchParams.key ?? ''} email={user?.primaryEmailAddress?.emailAddress ?? ''} />
}
