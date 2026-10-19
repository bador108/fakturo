import { nvidiaRoleConfig, nvidiaRoleModel, type NvidiaRole } from './config'
import { completeNvidia, parseJsonOutput } from './nvidia'
import { embedNvidia, rerankNvidia } from './nvidia-retrieval'
import { parseDocumentLayout } from './document-parse'
import { recognizeReceipt } from './receipt-vision'
import { NvidiaError, type NvidiaConfig, type NvidiaFailureDetails } from './nvidia-types'

export interface ModelCheck { role: NvidiaRole; model: string; configured: boolean; status: 'READY' | 'OK' | 'NOT_READY' | 'RATE_LIMIT' | 'PROVIDER_ERROR'; details?: NvidiaFailureDetails; durationMs?: number }
const roles: NvidiaRole[] = ['chat', 'vision', 'embedding', 'rerank', 'parse']
export function configuredModels(): ModelCheck[] {
  return roles.map(role => {
    const config = nvidiaRoleConfig(role)
    return { role, model: nvidiaRoleModel(role), configured: !!config, status: config ? 'READY' : 'NOT_READY' }
  })
}
export async function checkNvidiaModels(image: Uint8Array, configure: (role: NvidiaRole) => NvidiaConfig | null = nvidiaRoleConfig): Promise<ModelCheck[]> {
  return Promise.all(roles.map(async role => {
    const start = Date.now()
    const config = configure(role)
    if (!config) return { role, model: nvidiaRoleModel(role), configured: false, status: 'NOT_READY' as const }
    try {
      if (role === 'chat') {
        const output = await completeNvidia(config, [{ role: 'user', content: 'Return JSON only: {"ok":true}' }], 128)
        if ((parseJsonOutput(output) as { ok?: unknown })?.ok !== true) throw new NvidiaError('PROVIDER_ERROR')
      } else if (role === 'embedding') await embedNvidia(config, ['Fakturo invoice generator'], 'query')
      else if (role === 'rerank') await rerankNvidia(config, 'invoice', ['Fakturo creates invoices.', 'This document describes weather.'])
      else if (role === 'vision') await recognizeReceipt(config, image, 'image/png')
      else await parseDocumentLayout(config, image, 'image/png')
      return { role, model: config.model, configured: true, status: 'OK' as const, durationMs: Date.now() - start }
    } catch (error) {
      return { role, model: config.model, configured: true, status: error instanceof NvidiaError ? error.code : 'PROVIDER_ERROR' as const, details: error instanceof NvidiaError ? error.details ?? { reason: 'INVALID_OUTPUT' as const } : { reason: 'INVALID_OUTPUT' as const }, durationMs: Date.now() - start }
    }
  }))
}
