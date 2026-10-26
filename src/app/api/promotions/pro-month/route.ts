import { NextResponse } from 'next/server'
import { getProMonthOffer } from '@/lib/promotions/pro-month-server'

export const dynamic = 'force-dynamic'

// Public campaign facts only. Stripe remains the authority at actual redemption.
export async function GET() {
  return NextResponse.json(await getProMonthOffer(), {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=15, must-revalidate' },
  })
}
