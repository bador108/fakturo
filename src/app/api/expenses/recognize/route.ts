import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { getUserPlan, isPaid } from '@/lib/plan'
import { consumeQuota } from '@/lib/assistant/server-tools'
import { AssistantError } from '@/lib/assistant/gemini'
import { NVIDIA_OMNI_MODEL, NvidiaError } from '@/lib/ai/nvidia'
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
    const apiKey = process.env.NVIDIA_API_KEY
    if (!apiKey) return fail('NOT_READY', 503)
    if (!isPaid(await getUserPlan(userId))) return fail('PLAN_REQUIRED', 403)
    const mime = req.headers.get('content-type')?.split(';')[0]
    if (!mime || !['image/jpeg','image/png','image/webp'].includes(mime)) return fail('UNSUPPORTED_IMAGE', 415)
    const bytes = await readBoundedBody(req, MAX_VISION_BYTES)
    if (!bytes) return fail('IMAGE_TOO_LARGE', 413)
    if (!validReceiptImage(bytes, mime)) return fail('INVALID_IMAGE', 400)
    if (!await consumeQuota(`user:${userId}`)) return fail('RATE_LIMIT', 429)
    const result = await recognizeReceipt({ apiKey, model: process.env.NVIDIA_VISION_MODEL ?? NVIDIA_OMNI_MODEL }, bytes, mime)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof AssistantError) return fail(error.code, error.status)
    if (error instanceof NvidiaError) return fail(error.code, error.code === 'NOT_READY' ? 503 : error.code === 'RATE_LIMIT' ? 429 : 502)
    return fail('PROVIDER_ERROR', 502)
  }
}
