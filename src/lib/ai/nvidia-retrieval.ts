import { NVIDIA_EMBED_URL, nvidiaRequest, nvidiaRerankUrl } from './nvidia-http'
import { NvidiaError, type NvidiaConfig } from './nvidia-types'

export interface NvidiaRetrievalConfig { embedding: NvidiaConfig; rerank: NvidiaConfig }
export const EMBED_BATCH_SIZE = 32
export const embeddingText = (text: string) => text.slice(0, 1600)

export function validVector(value: unknown): value is number[] {
  if (!Array.isArray(value) || !value.length || value.length > 4096 || !value.every(n => typeof n === 'number' && Number.isFinite(n))) return false
  const magnitude = value.reduce((sum, n) => sum + n * n, 0)
  return Number.isFinite(magnitude) && magnitude > 1e-20
}
export async function embedNvidia(config: NvidiaConfig, input: string[], inputType: 'query' | 'passage'): Promise<number[][]> {
  if (!input.length || input.length > EMBED_BATCH_SIZE || input.some(text => !text.trim())) throw new NvidiaError('PROVIDER_ERROR')
  const data = await nvidiaRequest(config, NVIDIA_EMBED_URL, { model: config.model, input: input.map(embeddingText), input_type: inputType, encoding_format: 'float', truncate: 'END' }, 12_000)
  if (!Array.isArray(data.data) || data.data.length !== input.length) throw new NvidiaError('PROVIDER_ERROR')
  const vectors: number[][] = new Array(input.length)
  for (const item of data.data) {
    if (!Number.isInteger(item?.index) || item.index < 0 || item.index >= input.length || vectors[item.index] || !validVector(item.embedding)) throw new NvidiaError('PROVIDER_ERROR')
    vectors[item.index] = item.embedding
  }
  if (vectors.some(v => v.length !== vectors[0].length)) throw new NvidiaError('PROVIDER_ERROR')
  return vectors
}

export async function rerankNvidia(config: NvidiaConfig, query: string, passages: string[]): Promise<number[]> {
  if (!query.trim() || !passages.length || passages.length > 24) throw new NvidiaError('PROVIDER_ERROR')
  const data = await nvidiaRequest(config, nvidiaRerankUrl(config.model), {
    model: config.model, query: { text: embeddingText(query) }, passages: passages.map(text => ({ text: embeddingText(text) })), truncate: 'END',
  }, 10_000)
  if (!Array.isArray(data.rankings) || !data.rankings.length || data.rankings.length > passages.length) throw new NvidiaError('PROVIDER_ERROR')
  const seen = new Set<number>()
  const rankings = data.rankings.map(item => {
    if (!Number.isInteger(item?.index) || item.index < 0 || item.index >= passages.length || seen.has(item.index) || typeof item.logit !== 'number' || !Number.isFinite(item.logit)) throw new NvidiaError('PROVIDER_ERROR')
    seen.add(item.index)
    return { index: item.index as number, score: item.logit as number }
  })
  return rankings.sort((a, b) => b.score - a.score).map(item => item.index)
}
