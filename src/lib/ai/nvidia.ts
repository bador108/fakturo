// Server-side transport. Never import this module from a client component.
export const NVIDIA_OMNI_MODEL = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'
export interface NvidiaConfig { apiKey: string; model: string; fetcher?: typeof fetch }
export class NvidiaError extends Error {
  constructor(public code: 'NOT_READY' | 'RATE_LIMIT' | 'PROVIDER_ERROR') { super(code) }
}
export interface NvidiaMessage {
  role: 'system' | 'user' | 'assistant'
  content: string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[]
}
export function parseJsonOutput(text: string): unknown {
  // Accept a single JSON object, optionally fenced; never execute generated text.
  return JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
}
export async function completeNvidia(config: NvidiaConfig, messages: NvidiaMessage[], maxTokens = 4096): Promise<string> {
  if (!config.apiKey || !/^[a-zA-Z0-9._/-]{1,150}$/.test(config.model)) throw new NvidiaError('NOT_READY')
  try {
    const response = await (config.fetcher ?? fetch)('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.apiKey}`, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: config.model, messages, stream: false, max_tokens: maxTokens, reasoning_budget: 1024, temperature: 0.2, top_p: 0.95 }),
      signal: AbortSignal.timeout(40_000), cache: 'no-store',
    })
    if (!response.ok) throw new NvidiaError(response.status === 429 ? 'RATE_LIMIT' : 'PROVIDER_ERROR')
    const data = await response.json()
    const choice = data.choices?.[0]
    // Never display reasoning_content; truncated output must not prefill financial data.
    if (choice?.finish_reason !== 'stop' || typeof choice?.message?.content !== 'string' || !choice.message.content.trim()) throw new NvidiaError('PROVIDER_ERROR')
    return choice.message.content.trim()
  } catch (error) {
    if (error instanceof NvidiaError) throw error
    throw new NvidiaError('PROVIDER_ERROR')
  }
}
