export interface NvidiaConfig { apiKey: string; model: string; fetcher?: typeof fetch; timeoutMs?: number }
export interface NvidiaFailureDetails {
  httpStatus?: number
  reason?: 'HTTP_ERROR' | 'MODEL_RETIRED' | 'TIMEOUT' | 'NETWORK_ERROR' | 'INVALID_RESPONSE' | 'INCOMPLETE_OUTPUT' | 'INVALID_OUTPUT'
}
export class NvidiaError extends Error {
  constructor(public code: 'NOT_READY' | 'RATE_LIMIT' | 'PROVIDER_ERROR', public details?: NvidiaFailureDetails) { super(code) }
}
