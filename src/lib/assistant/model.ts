import { completeNvidia, parseJsonOutput, NvidiaError, type NvidiaConfig } from '../ai/nvidia'
import { actionInstructions, AssistantError, generateAction as generateGeminiAction, groundedSearch, responseSchema, type GeminiConfig } from './gemini'
import { parseModelAction } from './gemini'
import type { AssistantLocale, AssistantMessage, ModelAction } from './types'
import type { NvidiaRetrievalConfig } from '../ai/nvidia-retrieval'

export type AssistantConfig = ((GeminiConfig & { provider: 'gemini' }) | (NvidiaConfig & { provider: 'nvidia'; searchConfig?: GeminiConfig })) & { retrieval?: NvidiaRetrievalConfig }
function jsonSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(jsonSchema)
  if (!value || typeof value !== 'object') return value
  const source = value as Record<string, unknown>
  return Object.fromEntries(Object.entries(source).filter(([key]) => key !== 'nullable').map(([key, entry]) => [key, key === 'type' && typeof entry === 'string' ? source.nullable ? [entry.toLowerCase(), 'null'] : entry.toLowerCase() : jsonSchema(entry)]))
}
export async function generateAction(config: AssistantConfig, messages: AssistantMessage[], locale: AssistantLocale, context: unknown, final = false): Promise<ModelAction> {
  if (config.provider === 'gemini') return generateGeminiAction(config, messages, locale, context, final)
  try {
    const deadline = Date.now() + Math.min(config.timeoutMs ?? 45_000, 45_000)
    for (let attempt = 0; attempt < 2; attempt++) {
      const remaining = deadline - Date.now()
      if (remaining < 1000) throw new AssistantError('PROVIDER_ERROR',502,{reason:'TIMEOUT'})
      const output = await completeNvidia({ ...config, timeoutMs: remaining }, [
        { role: 'system', content: `${actionInstructions(locale, final)}\nJSON output contract (schema): ${JSON.stringify(jsonSchema(responseSchema))}\nYou have no browser or implicit access to the internet. Only the explicit backend tools can return external facts.${attempt ? '\nThe previous reply was not a valid action. Return a JSON object with kind and answer. If details are missing, use kind=answer and ask for them; do not emit a partial draft or an invalid operation.' : ''}` },
        { role: 'user', content: JSON.stringify({ messages, context }) },
      ])
      try { return parseModelAction(parseJsonOutput(output), locale) } catch {
        if (attempt === 1) throw new AssistantError('PROVIDER_ERROR',502,{reason:'INVALID_OUTPUT'})
      }
    }
    throw new AssistantError('PROVIDER_ERROR',502,{reason:'INVALID_OUTPUT'})
  } catch (error) {
    if (error instanceof AssistantError) throw error
    if (error instanceof NvidiaError) throw new AssistantError(error.code, error.code === 'NOT_READY' ? 503 : error.code === 'RATE_LIMIT' ? 429 : 502, error.details)
    throw new AssistantError('PROVIDER_ERROR', 502)
  }
}
export async function searchWeb(config: AssistantConfig, query: string, locale: AssistantLocale) {
  const searchConfig = config.provider === 'gemini' ? config : config.searchConfig
  // NVIDIA chat completions do not provide Google grounding. Never invent a searched answer.
  if (!searchConfig) throw new AssistantError('SEARCH_UNAVAILABLE', 503)
  return groundedSearch({ ...searchConfig, timeoutMs: config.timeoutMs }, query, locale)
}
export { AssistantError }
