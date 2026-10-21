import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { checkDependencies } from '@/lib/health'
import { logRuntimeError } from '@/lib/runtime-log'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 10

const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'Vary': 'Authorization', 'X-Robots-Tag': 'noindex' }

export async function GET(request: Request) {
  const secret = process.env.HEALTHCHECK_SECRET
  if (!secret || secret.length < 32) return NextResponse.json({ status: 'not_configured' }, { status: 503, headers })
  const supplied = request.headers.get('authorization') ?? ''
  const hash = (value: string) => createHash('sha256').update(value).digest()
  if (supplied.length > 4096 || !timingSafeEqual(hash(supplied), hash(`Bearer ${secret}`))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  }
  const health = await checkDependencies()
  if (health.status !== 'ok') {
    for (const [area, check] of Object.entries(health.checks)) {
      if (check.status !== 'ok' && check.status !== 'restricted') {
        logRuntimeError({ source: 'dependency', area: area === 'invoiceEmailQueue' || area === 'reminderQueue' ? 'email' : area as 'database' | 'authentication' | 'payments' | 'email', code: 'DEPENDENCY_UNAVAILABLE', status: check.httpStatus })
      }
    }
  }
  return NextResponse.json(health, { status: health.status === 'ok' ? 200 : 503, headers })
}
