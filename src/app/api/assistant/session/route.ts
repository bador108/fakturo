import { createHash } from 'node:crypto'
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Cookie, Authorization' }
  try {
    if (!/(?:^|;\s*)__session=[^;]+/.test(req.headers.get('cookie') ?? '') && !req.headers.get('authorization')) return NextResponse.json({ scope: null }, { headers })
    const { userId } = await auth()
    return NextResponse.json({ scope: userId ? createHash('sha256').update(userId).digest('hex') : null }, { headers })
  } catch {
    return NextResponse.json({ code: 'SESSION_UNAVAILABLE' }, { status: 503, headers })
  }
}
