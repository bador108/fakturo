import { auth, currentUser } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isAdmin } from '@/lib/stripe'
import { isSameOriginRequest } from '@/lib/ai/origin'
import { checkNvidiaModels } from '@/lib/ai/diagnostics'
import { consumeQuota } from '@/lib/assistant/server-tools'
import { AssistantError } from '@/lib/assistant/model'

export const runtime = 'nodejs'
export const maxDuration = 60
export async function POST(req: Request) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!isSameOriginRequest(req)) return NextResponse.json({ code: 'INVALID_REQUEST' }, { status: 403, headers })
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ code: 'UNAUTHORIZED' }, { status: 401, headers })
  const user = await currentUser()
  const email = user?.primaryEmailAddress
  if (user?.id !== userId || email?.verification?.status !== 'verified' || !isAdmin(email.emailAddress)) return NextResponse.json({ code: 'FORBIDDEN' }, { status: 403, headers })
  // Administrators explicitly run these bounded probes. Database failure is reported separately.
  const quota = await consumeQuota(`user:${userId}`).then(ok => ok ? 'OK' : 'RATE_LIMIT').catch(error => error instanceof AssistantError ? error.code : 'QUOTA_UNAVAILABLE')
  if (quota === 'RATE_LIMIT') return NextResponse.json({ code: 'RATE_LIMIT' }, { status: 429, headers })
  try {
    const image = new Uint8Array(await readFile(join(process.cwd(), 'tests/fixtures/nvidia-document.png')))
    const models = await checkNvidiaModels(image)
    return NextResponse.json({ models, quota }, { headers })
  } catch { return NextResponse.json({ code: 'PROVIDER_ERROR' }, { status: 502, headers }) }
}
