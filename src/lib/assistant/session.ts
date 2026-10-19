// Browser-side isolation only. Every account operation still authenticates on the server.
export interface ConversationLease { scope: string | null; generation: number }
export type ConversationSessionStatus = 'unverified' | 'ready' | 'unavailable'

export async function readConversationScope(): Promise<string | null> {
  const response = await fetch('/api/assistant/session', { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('SESSION_UNAVAILABLE')
  const value: unknown = await response.json()
  if (!value || typeof value !== 'object' || !('scope' in value) || (value.scope !== null && (typeof value.scope !== 'string' || !/^[a-f0-9]{64}$/.test(value.scope)))) throw new Error('SESSION_UNAVAILABLE')
  return value.scope as string | null
}

export class ConversationSession {
  private scope: string | null | undefined
  private version = 0
  private request = 0
  private status: ConversationSessionStatus = 'unverified'
  private pending: Promise<ConversationLease | null> | undefined

  constructor(private read: () => Promise<string | null>, private reset: (reason: 'account_changed' | 'unavailable' | 'forgotten') => void, private changed: (status: ConversationSessionStatus) => void) {}

  get generation(): number { return this.version }
  lease(): ConversationLease | null { return this.status === 'ready' && this.scope !== undefined ? { scope: this.scope, generation: this.version } : null }
  matches(lease: ConversationLease): boolean { return this.status === 'ready' && this.scope === lease.scope && this.version === lease.generation }

  invalidate(): void {
    this.request++
    this.pending = undefined
    this.status = 'unverified'
    this.changed(this.status)
  }

  forget(): void {
    this.version++
    this.scope = undefined
    this.invalidate()
    this.reset('forgotten')
  }

  refresh(): Promise<ConversationLease | null> {
    if (this.pending) return this.pending
    const request = this.request
    this.pending = (async () => {
      try {
        const next = await Promise.resolve().then(() => this.read())
        if (request !== this.request) return null
        if (this.scope !== undefined && this.scope !== next) { this.version++; this.reset('account_changed') }
        this.scope = next
        this.status = 'ready'
        this.changed(this.status)
        return this.lease()
      } catch {
        if (request !== this.request) return null
        this.version++
        this.scope = undefined
        this.status = 'unavailable'
        this.reset('unavailable')
        this.changed(this.status)
        return null
      } finally {
        if (request === this.request) this.pending = undefined
      }
    })()
    return this.pending
  }
}
