import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { isAdmin } from '@/lib/stripe'
import { runReminders } from '@/lib/reminders'
import { runInvoiceEmailOutbox } from '@/lib/invoiceEmailDelivery'
import { isSameOriginRequest } from '@/lib/ai/origin'

export const maxDuration = 60

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const db = createServiceClient()
  const { data: user, error: userError } = await db.from('users').select('email').eq('id', userId).single()
  if (userError) return NextResponse.json({ error: 'Account lookup unavailable' }, { status: 503 })
  if (!isAdmin(user?.email)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const { data, error } = await db.rpc('email_delivery_overview')
  if (error || !data) return NextResponse.json({ error: 'Delivery status unavailable' }, { status: 503 })
  return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } })
}

// Owner-only manual trigger for the reminders cron — no CRON_SECRET needed,
// gated by isAdmin(); the button lives in Settings → Správa (admin only).
export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isSameOriginRequest(req)) return NextResponse.json({ error: 'Invalid origin' }, { status: 403 })

  const db = createServiceClient()
  const { data: user, error: userError } = await db.from('users').select('email').eq('id', userId).single()
  if (userError) return NextResponse.json({ error: 'Account lookup unavailable' }, { status: 503 })
  if (!isAdmin(user?.email)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const deadline = Date.now() + 50_000
  try {
    const [result, invoices] = await Promise.all([
      runReminders({ deadline }),
      runInvoiceEmailOutbox({ deadline }),
    ])
    return NextResponse.json({ sent: result.sent, invoiceSent: invoices.sent, failed: result.failed + invoices.failed }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Email delivery unavailable' }, { status: 503 })
  }
}
