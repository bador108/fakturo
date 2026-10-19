import { nvidiaRoleConfig, nvidiaRetrievalConfig } from '../ai/config'
import type { AssistantConfig } from './model'

// Explicit role selection: a Gemini key never silently replaces the NVIDIA chat model.
export function assistantConfig(): AssistantConfig | null {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim()
  const gemini = geminiKey ? { apiKey: geminiKey, model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite' } : undefined
  const provider = process.env.FAKTIK_CHAT_PROVIDER?.trim() || 'nvidia'
  if (provider === 'gemini') return gemini ? { provider, ...gemini, retrieval: nvidiaRetrievalConfig() } : null
  if (provider !== 'nvidia') return null
  const nvidia = nvidiaRoleConfig('chat')
  return nvidia ? { provider, ...nvidia, searchConfig: gemini, retrieval: nvidiaRetrievalConfig() } : null
}
