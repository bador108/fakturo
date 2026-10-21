import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getOrCreateStripeCustomer, createSubscriptionCheckout } from '@/lib/stripe'
import { ensureUser } from '@/lib/ensureUser'
import { getPathname } from '@/i18n/navigation'
import { authReturnHref } from '@/lib/auth/return-to'

export default async function CheckoutPage({
  searchParams: searchParamsPromise,
}: {
  searchParams: Promise<{ plan?: string; billing?: string }>
}) {
  const searchParams = await searchParamsPromise
  const { userId } = await auth()

  const plan = searchParams.plan === 'start' ? 'start' : 'pro'
  const billing = searchParams.billing === 'annual' ? 'annual' : 'monthly'

  const locale = await getLocale()
  // Not logged in → send to sign-up, then come back here
  if (!userId) {
    const returnUrl = `${getPathname({ href: '/checkout', locale })}?plan=${plan}&billing=${billing}`
    redirect(`${locale === 'cs' ? '' : `/${locale}`}${authReturnHref('/sign-up', returnUrl)}`)
  }

  await ensureUser(userId)

  const user = await currentUser()
  const email = user?.emailAddresses[0]?.emailAddress ?? ''
  let url: string
  try {
    const customerId = await getOrCreateStripeCustomer(userId, email)
    url = await createSubscriptionCheckout({
      customerId, userId, plan, billing,
      cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://fakturo.online'}${locale === 'cs' ? '' : `/${locale}`}/settings`,
    })
  } catch {
    console.error('Subscription checkout page unavailable')
    const czech = locale === 'cs' || locale === 'sk'
    return <main className="mx-auto max-w-lg px-6 py-24"><h1 className="text-2xl font-semibold">{czech ? 'Platební bránu se nepodařilo otevřít' : 'Unable to open billing'}</h1><p className="mt-4 text-slate-600">{czech ? 'Zkus to za chvíli znovu. Pokud už máš předplatné, spravuje se v Nastavení.' : 'Try again in a moment. If you already subscribe, manage your subscription in Settings.'}</p><a className="mt-6 inline-block underline" href={getPathname({ href: '/settings', locale })}>{czech ? 'Přejít do Nastavení' : 'Go to Settings'}</a></main>
  }

  redirect(url)
}
