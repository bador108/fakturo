import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { runEmailDelivery } from '@/lib/emailDelivery'

export const maxDuration = 60
export async function POST(req: Request) {
  // A dedicated scheduler header keeps this nonce separate from Clerk's JWT
  // Authorization processing on the shared public API middleware.
  const token = /^[a-f0-9]{64}$/.test(req.headers.get('x-fakturo-delivery-token') ?? '') ? req.headers.get('x-fakturo-delivery-token') : null
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { data: allowed, error } = await createServiceClient().rpc('claim_email_delivery_invocation', { p_token: token })
    if (error) return NextResponse.json({ error: 'Delivery authorization unavailable' }, { status: 503 })
    if (allowed !== true) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    return NextResponse.json(await runEmailDelivery(), { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    console.error('Scheduled email delivery unavailable')
    return NextResponse.json({ error: 'Email delivery unavailable' }, { status: 503 })
  }
}
