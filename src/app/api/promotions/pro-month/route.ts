import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { getProMonthOffer } from '@/lib/promotions/pro-month-server'
import { visibleProMonthOffer } from '@/lib/promotions/pro-month'

export const dynamic = 'force-dynamic'

// Campaign status is public. The codes themselves are returned only to a signed-in
// account, so the response differs per visitor and must never be stored by a CDN.
export async function GET() {
  const { userId } = await auth()
  const offer = visibleProMonthOffer(await getProMonthOffer(), Boolean(userId))
  return NextResponse.json(offer, {
    headers: { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Authorization' },
  })
}
