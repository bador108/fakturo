import { parseInvoiceDraft } from './draft'
import { ASSISTANT_LOCALES, type AssistantMessage, type Citation, type InvoiceDraft } from './types'
import type { TaskConfirmation } from './tasks'

export type ConfirmationState = 'pending' | 'working' | 'done' | 'cancelled' | 'failed' | 'expired'
export interface ChatMessage extends AssistantMessage {
  id: string
  draft?: InvoiceDraft
  citations?: Citation[]
  actions?: Citation[]
  confirmation?: TaskConfirmation
  confirmationState?: ConfirmationState
  draftInAccount?: boolean
  draftScope?: string
  failed?: boolean
  completed?: boolean
  savedDraftUrl?: string
}
export const CHAT_MEMORY_TTL = 2 * 60 * 60_000
export const CHAT_MEMORY_KEY = 'faktik:conversation:v1'
export const CHAT_MAX_MESSAGES = 40
const MAX_STORED_CHARS = 150_000
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>
export interface ChatMemory { messages: ChatMessage[]; input: string; activityAt: number }
export const newChatMessage = (role: AssistantMessage['role'], content: string, extra: Partial<Omit<ChatMessage, 'id' | 'role' | 'content'>> = {}): ChatMessage => ({ id: globalThis.crypto.randomUUID(), role, content, ...extra })
const validScope = (scope: unknown): scope is string | null => scope === null || (typeof scope === 'string' && /^[a-f0-9]{64}$/.test(scope))
const record = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
function browserStorage(): Storage | undefined { try { return typeof window === 'undefined' ? undefined : window.sessionStorage } catch { return undefined } }
export function clearChatMemory(storage = browserStorage()): void { try { storage?.removeItem(CHAT_MEMORY_KEY) } catch { /* Private mode/storage restrictions must not break chat. */ } }
function citation(value: unknown, accountOnly = false): Citation | null {
  const item = record(value)
  if (!item || typeof item.title !== 'string' || item.title.length > 200 || typeof item.url !== 'string' || item.url.length > 2048) return null
  try {
    const url = new URL(item.url)
    return url.protocol === 'https:' && !url.username && !url.password && (!accountOnly || url.origin === 'https://fakturo.online') ? { title: item.title, url: url.href } : null
  } catch { return null }
}
function invoiceUrl(value: unknown): string | undefined {
  const link = citation({ title: '', url: value }, true)
  if (!link) return undefined
  const url = new URL(link.url), parts = url.pathname.split('/').filter(Boolean)
  if (parts.length === 3 && ASSISTANT_LOCALES.includes(parts[0] as typeof ASSISTANT_LOCALES[number])) parts.shift()
  return parts.length === 2 && parts[0] === 'invoices' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(parts[1]) ? `${url.origin}${url.pathname}` : undefined
}
function cachedMessage(value: unknown, scope: string | null): ChatMessage | null {
  const raw = record(value)
  if (!raw || typeof raw.id !== 'string' || !/^[\w-]{1,64}$/.test(raw.id) || !['user','assistant'].includes(String(raw.role)) || typeof raw.content !== 'string' || raw.content.length > 20_000) return null
  // An unfinished response placeholder is not a remembered assistant reply.
  if (!raw.content.trim()) return null
  const message: ChatMessage = { id: raw.id, role: raw.role as AssistantMessage['role'], content: raw.content }
  if (raw.failed === true) message.failed = true
  if (raw.role === 'user') return message
  if (raw.completed === true) message.completed = true
  for (const key of ['citations', 'actions'] as const) if (Array.isArray(raw[key])) message[key] = raw[key].flatMap(value => { const link = citation(value, key === 'actions'); return link ? [link] : [] }).slice(0, key === 'citations' ? 6 : 3)
  const draft = parseInvoiceDraft(raw.draft)
  if (draft && (raw.draftInAccount !== true || (scope !== null && raw.draftScope === scope))) {
    message.draft = draft
    if (raw.draftInAccount === true) { message.draftInAccount = true; message.draftScope = scope! }
  }
  const confirmation = record(raw.confirmation)
  if (scope !== null && confirmation && typeof confirmation.title === 'string' && confirmation.title.length <= 200 && Array.isArray(confirmation.lines) && confirmation.lines.length <= 60 && confirmation.lines.every(line => typeof line === 'string' && line.length <= 1200)) {
    const state = message.completed ? 'done' : ['pending','working','done','cancelled','failed','expired'].includes(String(raw.confirmationState)) ? raw.confirmationState as ConfirmationState : 'pending'
    message.confirmationState = state === 'working' ? 'failed' : state
    const token = typeof confirmation.token === 'string' && confirmation.token.length <= 32000 ? confirmation.token : ''
    message.confirmation = { title: confirmation.title, lines: confirmation.lines as string[], token: message.confirmationState === 'pending' ? token : '' }
    if (message.confirmationState === 'pending' && !token) message.confirmationState = 'expired'
  }
  const saved = invoiceUrl(raw.savedDraftUrl)
  if (scope !== null && saved) message.savedDraftUrl = saved
  return message
}
export function loadChatMemory(scope: string | null, now = Date.now(), storage = browserStorage()): ChatMemory | null {
  if (!validScope(scope)) return null
  try {
    const text = storage?.getItem(CHAT_MEMORY_KEY)
    if (!text) return null
    if (text.length > MAX_STORED_CHARS) { clearChatMemory(storage); return null }
    const raw = record(JSON.parse(text))
    if (!raw || raw.version !== 1 || raw.scope !== scope || typeof raw.activityAt !== 'number' || !Number.isFinite(raw.activityAt) || raw.activityAt > now || now - raw.activityAt >= CHAT_MEMORY_TTL || !Array.isArray(raw.messages) || raw.messages.length > CHAT_MAX_MESSAGES || typeof raw.input !== 'string' || raw.input.length > 6000) { clearChatMemory(storage); return null }
    const ids = new Set<string>()
    const messages = raw.messages.flatMap(value => { const message = cachedMessage(value, scope); if (!message || ids.has(message.id)) return []; ids.add(message.id); return [message] })
    return { messages, input: raw.input, activityAt: raw.activityAt }
  } catch { clearChatMemory(storage); return null }
}
export function saveChatMemory(scope: string | null, memory: ChatMemory, storage = browserStorage()): void {
  if (!storage || !validScope(scope)) return
  try {
    // Restore an interrupted write as uncertain, never as a fresh executable confirmation.
    const messages = memory.messages.slice(-CHAT_MAX_MESSAGES).flatMap(message => { const safe = cachedMessage(message, scope); return safe ? [safe] : [] })
    let encoded = JSON.stringify({ version: 1, scope, activityAt: memory.activityAt, messages, input: memory.input.slice(0,6000) })
    while (encoded.length > MAX_STORED_CHARS && messages.length > 1) { messages.shift(); encoded = JSON.stringify({ version: 1, scope, activityAt: memory.activityAt, messages, input: memory.input.slice(0,6000) }) }
    if (encoded.length <= MAX_STORED_CHARS) storage.setItem(CHAT_MEMORY_KEY, encoded)
  } catch { /* Storage quota failures leave the live in-memory conversation usable. */ }
}
