import { NVIDIA_OMNI_MODEL } from '../ai/nvidia'
import type { AssistantConfig } from './model'

// Read only on the server. Chat uses Gemini when available; receipt OCR keeps its own NVIDIA configuration.
export function assistantConfig(): AssistantConfig | null {
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim()
  if (geminiKey) return { provider: 'gemini', apiKey: geminiKey, model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.1-flash-lite' }
  const nvidiaKey = process.env.NVIDIA_API_KEY?.trim()
  return nvidiaKey ? { provider: 'nvidia', apiKey: nvidiaKey, model: process.env.NVIDIA_CHAT_MODEL?.trim() || NVIDIA_OMNI_MODEL } : null
}
