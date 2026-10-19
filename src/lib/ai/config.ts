import type { NvidiaConfig } from './nvidia'

export const NVIDIA_MODELS = {
  chat: 'nvidia/nemotron-3-nano-30b-a3b',
  vision: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
  embedding: 'nvidia/llama-nemotron-embed-1b-v2',
  rerank: 'nvidia/llama-nemotron-rerank-1b-v2',
  parse: 'nvidia/nemotron-parse',
} as const
export type NvidiaRole = keyof typeof NVIDIA_MODELS
const variables: Record<NvidiaRole, string> = { chat: 'NVIDIA_CHAT_MODEL', vision: 'NVIDIA_VISION_MODEL', embedding: 'NVIDIA_EMBEDDING_MODEL', rerank: 'NVIDIA_RERANK_MODEL', parse: 'NVIDIA_PARSE_MODEL' }
export const nvidiaRoleModel = (role: NvidiaRole) => process.env[variables[role]]?.trim() || NVIDIA_MODELS[role]

export function nvidiaRoleConfig(role: NvidiaRole): NvidiaConfig | null {
  const apiKey = process.env.NVIDIA_API_KEY?.trim()
  return apiKey ? { apiKey, model: nvidiaRoleModel(role) } : null
}
export function nvidiaRetrievalConfig() {
  if (process.env.FAKTIK_RETRIEVAL === 'local') return undefined
  const embedding = nvidiaRoleConfig('embedding'), rerank = nvidiaRoleConfig('rerank')
  return embedding && rerank ? { embedding, rerank } : undefined
}
