import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { EMBED_BATCH_SIZE, embedNvidia, embeddingText, validVector } from '../ai/nvidia-retrieval'
import type { NvidiaConfig } from '../ai/nvidia-types'
import { ASSISTANT_LOCALES, type AssistantLocale } from './types'
import type { Chunk } from './knowledge'

export interface KnowledgeIndex { version: 1; model: string; fingerprint: string; vectors: number[][] }
export const indexDirectory = () => join(process.cwd(), '.faktik-index')
export const chunkText = (chunk: Chunk) => `${chunk.title}\n${chunk.text}`
export function knowledgeFingerprint(chunks: Chunk[]): string {
  return createHash('sha256').update(JSON.stringify(chunks.map(c => [c.url, embeddingText(chunkText(c))]))).digest('hex')
}
export async function buildKnowledgeIndex(config: NvidiaConfig, chunks: Chunk[]): Promise<KnowledgeIndex> {
  const vectors: number[][] = []
  for (let offset = 0; offset < chunks.length; offset += EMBED_BATCH_SIZE) {
    const batch = chunks.slice(offset, offset + EMBED_BATCH_SIZE).map(chunkText)
    const embeddings = await embedNvidia(config, batch, 'passage')
    vectors.push(...embeddings.map(vector => vector.map(n => Number(n.toFixed(7)))))
  }
  const result: KnowledgeIndex = { version: 1, model: config.model, fingerprint: knowledgeFingerprint(chunks), vectors }
  if (!validKnowledgeIndex(result, config.model, chunks)) throw new Error('Invalid knowledge index')
  return result
}
export function validKnowledgeIndex(value: unknown, model: string, chunks: Chunk[]): value is KnowledgeIndex {
  if (!value || typeof value !== 'object') return false
  const index = value as KnowledgeIndex
  return index.version === 1 && index.model === model && index.fingerprint === knowledgeFingerprint(chunks) && Array.isArray(index.vectors) && index.vectors.length === chunks.length && index.vectors.every(v => validVector(v) && v.length === index.vectors[0].length)
}
const cache = new Map<string, KnowledgeIndex>()
export function loadKnowledgeIndex(locale: AssistantLocale, model: string, chunks: Chunk[]): KnowledgeIndex | null {
  if (!ASSISTANT_LOCALES.includes(locale)) return null
  const key = `${locale}:${model}:${knowledgeFingerprint(chunks)}`
  if (cache.has(key)) return cache.get(key)!
  try {
    const value: unknown = JSON.parse(gunzipSync(readFileSync(join(indexDirectory(), `${locale}.json.gz`)), { maxOutputLength: 16 * 1024 * 1024 }).toString('utf8'))
    if (!validKnowledgeIndex(value, model, chunks)) return null
    cache.set(key, value)
    return value
  } catch { return null }
}
export function rankEmbeddings(query: number[], vectors: number[][]): number[] {
  if (!validVector(query) || vectors.some(v => !validVector(v) || v.length !== query.length)) throw new Error('Invalid embedding dimensions')
  const norm = (v: number[]) => Math.sqrt(v.reduce((sum, n) => sum + n * n, 0))
  const queryNorm = norm(query)
  return vectors.map((vector, index) => ({ index, score: vector.reduce((sum, n, i) => sum + n * query[i], 0) / (norm(vector) * queryNorm) })).sort((a, b) => b.score - a.score).map(item => item.index)
}
