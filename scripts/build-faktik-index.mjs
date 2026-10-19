import fs from 'node:fs'
import path from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { assistantRuntime } from './faktik-runtime.mjs'

const required = process.argv.includes('--required')
if (!process.env.NVIDIA_API_KEY?.trim() || process.env.FAKTIK_RETRIEVAL === 'local' || (!required && process.env.FAKTIK_INDEX_ON_BUILD === '0')) {
  console.log('Faktík: embedding index skipped; local knowledge and chat remain available.')
  if (required) process.exitCode = 1
} else {
  const runtime = assistantRuntime()
  try {
    const { nvidiaRetrievalConfig } = runtime.load('ai/config.js')
    const { knowledgeChunks } = runtime.load('assistant/knowledge.js')
    const { buildKnowledgeIndex, loadKnowledgeIndex, validKnowledgeIndex, indexDirectory } = runtime.load('assistant/retrieval-index.js')
    const { ASSISTANT_LOCALES } = runtime.load('assistant/types.js')
    const config = nvidiaRetrievalConfig()?.embedding
    if (!config) {
      console.log('Faktík: retrieval models are unavailable or retired; using local knowledge without API calls.')
      if (required) process.exitCode = 1
    } else {
      // Pace initial indexing for trial API quotas; warm builds reuse the content-addressed cache.
      const requestedInterval = Number(process.env.FAKTIK_INDEX_REQUEST_INTERVAL_MS ?? 2000)
      const interval = Number.isFinite(requestedInterval) ? Math.max(0, Math.min(10_000, requestedInterval)) : 2000
      let previousRequest = 0
      config.fetcher = async (...args) => {
        const delay = interval - (Date.now() - previousRequest)
        if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay))
        previousRequest = Date.now()
        return fetch(...args)
      }
      fs.mkdirSync(indexDirectory(), { recursive: true })
      const cacheDirectory = path.join(process.cwd(), '.next/cache/faktik-index')
      fs.mkdirSync(cacheDirectory, { recursive: true })
      for (const locale of ASSISTANT_LOCALES) {
        const chunks = knowledgeChunks(locale)
        if (loadKnowledgeIndex(locale, config.model, chunks)) { console.log(`Faktík ${locale}: existing index is current.`); continue }
        const destination = path.join(indexDirectory(), `${locale}.json.gz`)
        const cached = path.join(cacheDirectory, `${locale}.json.gz`)
        try {
          const bytes = fs.readFileSync(cached)
          const value = JSON.parse(gunzipSync(bytes, { maxOutputLength: 16 * 1024 * 1024 }).toString('utf8'))
          if (validKnowledgeIndex(value, config.model, chunks)) {
            fs.writeFileSync(destination, bytes)
            console.log(`Faktík ${locale}: restored current index from build cache.`)
            continue
          }
        } catch { /* No usable build cache. Generate only the current public documentation. */ }
        const index = await buildKnowledgeIndex(config, chunks)
        fs.writeFileSync(`${destination}.tmp`, gzipSync(JSON.stringify(index)))
        fs.renameSync(`${destination}.tmp`, destination)
        fs.copyFileSync(destination, cached)
        console.log(`Faktík ${locale}: indexed ${chunks.length} public documentation passages.`)
      }
    }
  } catch (error) {
    console.error('Faktík: embedding index could not be completed; chat will use local retrieval.', { code: error?.code ?? 'INDEX_ERROR' })
    if (required) process.exitCode = 1
  } finally { runtime.cleanup() }
}
