import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { readBoundedBody } from '@/lib/ai/body'
import { isSameOriginRequest } from '@/lib/ai/origin'
import { verifyTask } from '@/lib/assistant/task-token'
import { claimTask, TaskError, taskTarget } from '@/lib/assistant/task-server'
import { dispatchTask } from '@/lib/assistant/task-dispatch'
import { appLink, validRecordId } from '@/lib/assistant/tasks'
import { InvoiceContextError } from '@/lib/assistant/invoice-context'

export const runtime = 'nodejs'
export const maxDuration = 60
export async function POST(req: Request) {
  const headers = { 'Cache-Control': 'no-store' }
  const fail = (code: string, status: number) => NextResponse.json({ code }, { status, headers })
  if (!isSameOriginRequest(req)) return fail('INVALID_REQUEST', 403)
  const { userId } = await auth()
  if (!userId) return fail('UNAUTHORIZED', 401)
  try {
    const bytes = await readBoundedBody(req, 36000)
    if (!bytes) return fail('INVALID_REQUEST', 413)
    let input: unknown
    try { input = JSON.parse(new TextDecoder().decode(bytes)) } catch { return fail('INVALID_REQUEST', 400) }
    if (!input || typeof input !== 'object' || !('token' in input)) return fail('INVALID_REQUEST', 400)
    const signed = verifyTask(input.token, userId)
    if (!signed) return fail('TASK_EXPIRED', 409)
    // Atomic claim is shared by all server instances and happens before any application mutation.
    await claimTask(signed)
    const result = await dispatchTask(signed.task, req)
    const payload = await result.json().catch(() => null)
    if (!result.ok) {
      const code = ['START_REQUIRED', 'PRO_REQUIRED', 'LOCKED', 'INVALID', 'DUPLICATE_NUMBER'].includes(payload?.code) ? payload.code : 'TASK_FAILED'
      console.error('Faktík confirmed operation failed', { operation: signed.task.operation, status: result.status })
      return fail(code, result.status)
    }
    const { page } = taskTarget(signed.task)
    const id = signed.task.operation.startsWith('delete_') ? undefined : validRecordId(payload?.id) ? payload.id : signed.task.id
    return NextResponse.json({ ok: true, action: appLink(signed.locale, page, id) }, { headers })
  } catch (error) {
    if (error instanceof TaskError) return fail(error.code, error.status)
    if (error instanceof InvoiceContextError) return fail(error.code, error.code === 'INVOICE_DATABASE_UNAVAILABLE' ? 503 : 409)
    console.error('Faktík confirmation unavailable')
    return fail('TASK_FAILED', 503)
  }
}
