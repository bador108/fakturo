import { NextResponse } from 'next/server'
import { getCnbRates } from '@/lib/fx'

// Kurzy ČNB pro formulář faktury (přepočet do domácí měny). Veřejná data, cache 4 h.
export async function GET() {
  return NextResponse.json(await getCnbRates(), {
    headers: { 'Cache-Control': 'public, s-maxage=14400, stale-while-revalidate=86400' },
  })
}
