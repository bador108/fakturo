import { auth, currentUser } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { getOrCreateStripeCustomer, createSubscriptionCheckout } from '@/lib/stripe'
import { ensureUser } from '@/lib/ensureUser'
import { getPathname } from '@/i18n/navigation'

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: { plan?: string; billing?: string }
}) {
  const { userId } = await auth()

  const plan = searchParams.plan === 'start' ? 'start' : 'pro'
  const billing = searchParams.billing === 'annual' ? 'annual' : 'monthly'

  const locale = await getLocale()
  // Not logged in → send to sign-up, then come back here
  if (!userId) {
    const returnUrl = `${getPathname({ href: '/checkout', locale })}?plan=${plan}&billing=${billing}`
    redirect(`${getPathname({ href: '/sign-up', locale })}?redirect_url=${encodeURIComponent(returnUrl)}`)
  }

  await ensureUser(userId)

  const user = await currentUser()
  const email = user?.emailAddresses[0]?.emailAddress ?? ''
  const customerId = await getOrCreateStripeCustomer(userId, email)
  const url = await createSubscriptionCheckout({
    customerId, userId, plan, billing,
    cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}${locale === 'cs' ? '' : `/${locale}`}/#cenik`,
  })

  redirect(url)
}
