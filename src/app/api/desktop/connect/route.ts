import { auth, clerkClient } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { isSameOriginRequest } from '@/lib/ai/origin'
import { sealTicket, validConnection } from '../../../../../desktop/handoff.cjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store' }
  // Ticket minting requires a browser's same-origin JSON POST, never a GET or a
  // client-supplied userId. There is no credential in the installer or web URL.
  if (!req.headers.get('origin') || !isSameOriginRequest(req) || !req.headers.get('content-type')?.startsWith('application/json') || req.headers.get('sec-fetch-site') === 'cross-site') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers })
  }
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  const text = await req.text()
  if (text.length > 1024) return NextResponse.json({ error: 'Invalid connection' }, { status: 400, headers })
  let connection: unknown
  try { connection = JSON.parse(text) } catch { /* handled below */ }
  if (!validConnection(connection)) return NextResponse.json({ error: 'Invalid connection' }, { status: 400, headers })
  try {
    const client = await clerkClient()
    const token = await client.signInTokens.createSignInToken({ userId, expiresInSeconds: 90 })
    const callback = sealTicket(connection, token.token)
    return NextResponse.json({ callback }, { headers })
  } catch {
    // Deliberately exclude Clerk errors: they can contain a sign-in credential.
    return NextResponse.json({ error: 'Connection failed' }, { status: 502, headers })
  }
}
