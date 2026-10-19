import { NvidiaError, type NvidiaConfig } from './nvidia-types'

export const NVIDIA_CHAT_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'
export const NVIDIA_EMBED_URL = 'https://integrate.api.nvidia.com/v1/embeddings'
export function nvidiaRerankUrl(model: string) {
  if (!/^nvidia\/[a-z0-9-]{1,120}$/.test(model)) throw new NvidiaError('NOT_READY')
  return `https://ai.api.nvidia.com/v1/retrieval/${model}/reranking`
}

export async function nvidiaRequest(config: NvidiaConfig, url: string, body: unknown, timeout = 20_000): Promise<Record<string, unknown>> {
  if (!config.apiKey || !/^[a-zA-Z0-9._/-]{1,150}$/.test(config.model)) throw new NvidiaError('NOT_READY')
  if (url !== NVIDIA_CHAT_URL && url !== NVIDIA_EMBED_URL && url !== nvidiaRerankUrl(config.model)) throw new NvidiaError('NOT_READY')
  let received = false
  try {
    const response = await (config.fetcher ?? fetch)(url, {
      method: 'POST', headers: { Authorization: `Bearer ${config.apiKey}`, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(Math.max(1, Math.min(timeout, config.timeoutMs ?? timeout))), cache: 'no-store',
    })
    received = true
    if (!response.ok) {
      console.error('Faktík NVIDIA request failed', { model: config.model, status: response.status })
      throw new NvidiaError(response.status === 429 ? 'RATE_LIMIT' : [401, 403, 404, 410].includes(response.status) ? 'NOT_READY' : 'PROVIDER_ERROR', { httpStatus: response.status, reason: response.status === 410 ? 'MODEL_RETIRED' : 'HTTP_ERROR' })
    }
    const data: unknown = await response.json()
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new NvidiaError('PROVIDER_ERROR', { reason: 'INVALID_RESPONSE' })
    return data as Record<string, unknown>
  } catch (error) {
    if (error instanceof NvidiaError) throw error
    const timeout = error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)
    throw new NvidiaError('PROVIDER_ERROR', { reason: timeout ? 'TIMEOUT' : received ? 'INVALID_RESPONSE' : 'NETWORK_ERROR' })
  }
}
