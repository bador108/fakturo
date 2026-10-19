export interface NvidiaConfig { apiKey: string; model: string; fetcher?: typeof fetch; timeoutMs?: number }
export class NvidiaError extends Error {
  constructor(public code: 'NOT_READY' | 'RATE_LIMIT' | 'PROVIDER_ERROR') { super(code) }
}
