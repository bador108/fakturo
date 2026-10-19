import type { NvidiaConfig } from './nvidia'

export const NVIDIA_MODELS = {
  chat: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
  vision: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
  embedding: 'nvidia/llama-nemotron-embed-1b-v2',
  rerank: 'nvidia/llama-nemotron-rerank-1b-v2',
  parse: 'nvidia/nemotron-parse',
} as const
export type NvidiaRole = keyof typeof NVIDIA_MODELS
const variables: Record<NvidiaRole, string> = { chat: 'NVIDIA_CHAT_MODEL', vision: 'NVIDIA_VISION_MODEL', embedding: 'NVIDIA_EMBEDDING_MODEL', rerank: 'NVIDIA_RERANK_MODEL', parse: 'NVIDIA_PARSE_MODEL' }
// Confirmed HTTP 410 responses in production. Do not keep spending requests on these IDs.
const retiredModels = new Set(['nvidia/nemotron-3-nano-30b-a3b', 'nvidia/llama-nemotron-embed-1b-v2', 'nvidia/llama-nemotron-rerank-1b-v2'])
export const isRetiredNvidiaModel = (model: string) => retiredModels.has(model)
export function nvidiaRoleModel(role: NvidiaRole): string {
  const model = process.env[variables[role]]?.trim() || NVIDIA_MODELS[role]
  // Migrate the previous chat default even when it was copied into Vercel's environment.
  return role === 'chat' && model === 'nvidia/nemotron-3-nano-30b-a3b' ? NVIDIA_MODELS.chat : model
}

export function nvidiaRoleConfig(role: NvidiaRole): NvidiaConfig | null {
  const apiKey = process.env.NVIDIA_API_KEY?.trim()
  const model = nvidiaRoleModel(role)
  return apiKey && !isRetiredNvidiaModel(model) ? { apiKey, model } : null
}
export function nvidiaRetrievalConfig() {
  if (process.env.FAKTIK_RETRIEVAL === 'local') return undefined
  const embedding = nvidiaRoleConfig('embedding'), rerank = nvidiaRoleConfig('rerank')
  return embedding && rerank ? { embedding, rerank } : undefined
}
