import { NVIDIA_OMNI_MODEL } from '../ai/nvidia'
import type { AssistantConfig } from './model'

// Read only on the server. NVIDIA takes precedence when configured.
export function assistantConfig(): AssistantConfig | null {
  const gemini = process.env.GEMINI_API_KEY ? { apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite' } : undefined
  if (process.env.NVIDIA_API_KEY) return { provider: 'nvidia', apiKey: process.env.NVIDIA_API_KEY, model: process.env.NVIDIA_CHAT_MODEL ?? NVIDIA_OMNI_MODEL, searchConfig: gemini }
  return gemini ? { provider: 'gemini', ...gemini } : null
}
