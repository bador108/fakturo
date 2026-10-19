import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { ASSISTANT_LOCALES, type AssistantLocale } from './types'
import { parseAppTask } from './task-validation'
import type { AppTask } from './tasks'

export interface SignedTask { version: 1; userId: string; locale: AssistantLocale; expires: number; nonce: string; expected: string | null; task: AppTask }
function signingKey(secret = process.env.CLERK_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY): string {
  if (!secret || secret.length < 24) throw new Error('TASK_NOT_CONFIGURED')
  return createHmac('sha256', secret).update('faktik-confirmed-tasks-v1').digest('hex')
}
export function signTask(task: AppTask, userId: string, locale: AssistantLocale, expected: string | null, secret?: string, now = Date.now()): string {
  const data: SignedTask = { version: 1, task, userId, locale, expected, expires: now + 10 * 60_000, nonce: randomUUID() }
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url')
  const signature = createHmac('sha256', signingKey(secret)).update(payload).digest('base64url')
  return `${payload}.${signature}`
}
export function verifyTask(token: unknown, userId: string, secret?: string, now = Date.now()): SignedTask | null {
  if (typeof token !== 'string' || token.length > 32000 || !/^[\w-]+\.[\w-]+$/.test(token)) return null
  const [payload, signature] = token.split('.')
  const expected = createHmac('sha256', signingKey(secret)).update(payload).digest()
  const actual = Buffer.from(signature, 'base64url')
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  try {
    const value: SignedTask = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (value.version !== 1 || value.userId !== userId || !ASSISTANT_LOCALES.includes(value.locale) || typeof value.expires !== 'number' || value.expires <= now || value.expires > now + 10 * 60_000 || typeof value.nonce !== 'string' || !/^[\w-]{36}$/.test(value.nonce) || (value.expected !== null && !/^[a-f0-9]{64}$/.test(value.expected))) return null
    const task = parseAppTask(value.task)
    return task ? { ...value, task } : null
  } catch { return null }
}
