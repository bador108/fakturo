import { completeNvidia, parseJsonOutput, NvidiaError, type NvidiaConfig } from '../ai/nvidia'
import { actionInstructions, AssistantError, generateAction as generateGeminiAction, groundedSearch, responseSchema, type GeminiConfig } from './gemini'
import { parseModelAction } from './gemini'
import type { AssistantLocale, AssistantMessage, ModelAction } from './types'
import type { NvidiaRetrievalConfig } from '../ai/nvidia-retrieval'

export type AssistantConfig = ((GeminiConfig & { provider: 'gemini' }) | (NvidiaConfig & { provider: 'nvidia'; searchConfig?: GeminiConfig })) & { retrieval?: NvidiaRetrievalConfig }
export async function generateAction(config: AssistantConfig, messages: AssistantMessage[], locale: AssistantLocale, context: unknown, final = false): Promise<ModelAction> {
  if (config.provider === 'gemini') return generateGeminiAction(config, messages, locale, context, final)
  try {
    const output = await completeNvidia(config, [
      { role: 'system', content: `${actionInstructions(locale, final)}\nJSON output contract (schema): ${JSON.stringify(responseSchema)}\nYou have no browser or implicit access to the internet. Only the explicit backend tools can return external facts.` },
      { role: 'user', content: JSON.stringify({ messages, context }) },
    ])
    return parseModelAction(parseJsonOutput(output))
  } catch (error) {
    if (error instanceof AssistantError) throw error
    if (error instanceof NvidiaError) throw new AssistantError(error.code, error.code === 'NOT_READY' ? 503 : error.code === 'RATE_LIMIT' ? 429 : 502)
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
