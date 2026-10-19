// Server-side transport. Never import this module from a client component.
import { NVIDIA_CHAT_URL, nvidiaRequest } from './nvidia-http'
import { NvidiaError, type NvidiaConfig } from './nvidia-types'
export { NvidiaError, type NvidiaConfig } from './nvidia-types'
export const NVIDIA_OMNI_MODEL = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'
export interface NvidiaMessage {
  role: 'system' | 'user' | 'assistant'
  content: string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[]
}
export function parseJsonOutput(text: string): unknown {
  // Accept a single JSON object, optionally fenced; never execute generated text.
  const final = text.trim().replace(/^<think\b[^>]*>[\s\S]*?<\/think>\s*/i, '')
  return JSON.parse(final.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''))
}
export async function completeNvidia(config: NvidiaConfig, messages: NvidiaMessage[], maxTokens = 4096): Promise<string> {
  try {
    const first = messages[0]
    const direct = '/no_think\nReturn only the final JSON result, without reasoning or think blocks.\n'
    const prepared: NvidiaMessage[] = first?.role === 'system' && typeof first.content === 'string'
      ? [{ ...first, content: direct + first.content }, ...messages.slice(1)]
      : [{ role: 'system', content: direct }, ...messages]
    const data = await nvidiaRequest(config, NVIDIA_CHAT_URL, {
      model: config.model, messages: prepared, stream: false, max_tokens: maxTokens,
      chat_template_kwargs: { enable_thinking: false }, response_format: { type: 'json_object' }, temperature: 0.2,
      ...(config.model === NVIDIA_OMNI_MODEL ? { top_k: 1 } : { top_p: 0.95 }),
    }, 30_000)
    const choice = (data.choices as { finish_reason?: string; message?: { content?: unknown } }[] | undefined)?.[0]
    // Never display reasoning_content; truncated output must not prefill financial data.
    if (choice?.finish_reason === 'length') throw new NvidiaError('PROVIDER_ERROR', { reason: 'INCOMPLETE_OUTPUT' })
    if (choice?.finish_reason !== 'stop' || typeof choice?.message?.content !== 'string' || !choice.message.content.trim()) throw new NvidiaError('PROVIDER_ERROR', { reason: 'INVALID_OUTPUT' })
    return choice.message.content.trim()
  } catch (error) {
    if (error instanceof NvidiaError) throw error
    throw new NvidiaError('PROVIDER_ERROR')
  }
}
