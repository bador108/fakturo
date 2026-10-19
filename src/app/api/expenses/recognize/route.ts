import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { getUserPlan, isPaid } from '@/lib/plan'
import { consumeQuota } from '@/lib/assistant/server-tools'
import { AssistantError } from '@/lib/assistant/gemini'
import { NvidiaError } from '@/lib/ai/nvidia'
import { nvidiaRoleConfig } from '@/lib/ai/config'
import { recognizeStructuredReceipt } from '@/lib/ai/document-parse'
import { MAX_VISION_BYTES, recognizeReceipt, validReceiptImage } from '@/lib/ai/receipt-vision'
import { readBoundedBody } from '@/lib/ai/body'
import { isSameOriginRequest } from '@/lib/ai/origin'

export const runtime = 'nodejs'
export const maxDuration = 60
const fail = (code: string, status: number) => NextResponse.json({ code }, { status, headers: { 'Cache-Control': 'no-store' } })
export async function POST(req: Request) {
  try {
    const { userId } = await auth()
    if (!userId) return fail('UNAUTHORIZED', 401)
    if (!isSameOriginRequest(req)) return fail('INVALID_REQUEST', 403)
    const vision = nvidiaRoleConfig('vision'), parse = nvidiaRoleConfig('parse')
    if (!vision || !parse) return fail('NOT_READY', 503)
    if (!isPaid(await getUserPlan(userId))) return fail('PLAN_REQUIRED', 403)
    const mime = req.headers.get('content-type')?.split(';')[0]
    if (!mime || !['image/jpeg','image/png','image/webp'].includes(mime)) return fail('UNSUPPORTED_IMAGE', 415)
    const bytes = await readBoundedBody(req, MAX_VISION_BYTES)
    if (!bytes) return fail('IMAGE_TOO_LARGE', 413)
    if (!validReceiptImage(bytes, mime)) return fail('INVALID_IMAGE', 400)
    if (!await consumeQuota(`user:${userId}`)) return fail('RATE_LIMIT', 429)
    const result = req.headers.get('x-faktik-reader') === 'layout'
      ? await recognizeStructuredReceipt({ ...parse, timeoutMs: 20_000 }, { ...vision, timeoutMs: 20_000 }, bytes, mime)
      : await recognizeReceipt(vision, bytes, mime)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof AssistantError) return fail(error.code, error.status)
    if (error instanceof NvidiaError) return fail(error.code, error.code === 'NOT_READY' ? 503 : error.code === 'RATE_LIMIT' ? 429 : 502)
    return fail('PROVIDER_ERROR', 502)
  }
}
