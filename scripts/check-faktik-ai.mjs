import fs from 'node:fs'
import { assistantRuntime } from './faktik-runtime.mjs'

const runtime = assistantRuntime()
try {
  const { assistantConfig } = runtime.load('assistant/config.js')
  const { configuredModels, checkNvidiaModels } = runtime.load('ai/diagnostics.js')
  console.log(`Faktík chat provider: ${assistantConfig()?.provider ?? 'not configured'}`)
  if (!process.env.NVIDIA_API_KEY?.trim()) {
    console.table(configuredModels())
    console.error('Set NVIDIA_API_KEY in this process to verify active API models. No model weights are downloaded.')
    process.exitCode = 1
  } else {
    const image = new Uint8Array(fs.readFileSync('tests/fixtures/nvidia-document.png'))
    const results = await checkNvidiaModels(image)
    console.table(results)
    console.log('This checks provider APIs only. The app also requires the Supabase quota function from migration16.sql.')
    if (results.some(result => result.status !== 'OK' && !(result.status === 'RETIRED' && !result.configured))) process.exitCode = 1
  }
} finally { runtime.cleanup() }
