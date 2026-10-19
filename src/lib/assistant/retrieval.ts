import { embedNvidia, rerankNvidia, type NvidiaRetrievalConfig } from '../ai/nvidia-retrieval'
import { knowledgeChunks, retrieveKnowledge, type Chunk } from './knowledge'
import { chunkText, loadKnowledgeIndex, rankEmbeddings } from './retrieval-index'
import type { AssistantLocale } from './types'

export async function retrieveAssistantKnowledge(question: string, locale: AssistantLocale, config?: NvidiaRetrievalConfig, loadIndex = loadKnowledgeIndex): Promise<Chunk[]> {
  let candidates = retrieveKnowledge(question, locale, 12)
  if (!config) return candidates.slice(0, 5)
  // Indexes contain public product documentation only. Account tools never enter the index.
  const chunks = knowledgeChunks(locale)
  const index = loadIndex(locale, config.embedding.model, chunks)
  if (index) {
    try {
      const [query] = await embedNvidia(config.embedding, [question], 'query')
      candidates = rankEmbeddings(query, index.vectors).slice(0, 12).map(i => chunks[i])
    } catch { console.warn('Faktík embedding search unavailable; using local retrieval') }
  }
  try {
    const order = await rerankNvidia(config.rerank, question, candidates.map(chunkText))
    return order.slice(0, 5).map(i => candidates[i])
  } catch {
    // Retrieval failure must not prevent an otherwise working chat provider from answering.
    console.warn('Faktík reranking unavailable; using local retrieval')
    return candidates.slice(0, 5)
  }
}
