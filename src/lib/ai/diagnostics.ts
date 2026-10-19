import { isRetiredNvidiaModel, nvidiaRoleConfig, nvidiaRoleModel, type NvidiaRole } from './config'
import { completeNvidia, parseJsonOutput } from './nvidia'
import { embedNvidia, rerankNvidia } from './nvidia-retrieval'
import { parseDocumentLayout } from './document-parse'
import { recognizeReceipt } from './receipt-vision'
import { NvidiaError, type NvidiaConfig, type NvidiaFailureDetails } from './nvidia-types'

export interface ModelCheck { role: NvidiaRole; model: string; configured: boolean; status: 'READY' | 'OK' | 'NOT_READY' | 'RETIRED' | 'RATE_LIMIT' | 'PROVIDER_ERROR'; details?: NvidiaFailureDetails; durationMs?: number }
const roles: NvidiaRole[] = ['chat', 'vision', 'embedding', 'rerank', 'parse']
function inactiveModel(role: NvidiaRole, model = nvidiaRoleModel(role)): ModelCheck {
  return isRetiredNvidiaModel(model) ? { role, model, configured: false, status: 'RETIRED', details: { reason: 'MODEL_RETIRED' } } : { role, model, configured: false, status: 'NOT_READY' }
}
export function configuredModels(): ModelCheck[] {
  return roles.map(role => {
    const config = nvidiaRoleConfig(role)
    return config ? { role, model: config.model, configured: true, status: 'READY' } : inactiveModel(role)
  })
}
export async function checkNvidiaModels(image: Uint8Array, configure: (role: NvidiaRole) => NvidiaConfig | null = nvidiaRoleConfig): Promise<ModelCheck[]> {
  return Promise.all(roles.map(async role => {
    const start = Date.now()
    const config = configure(role)
    if (!config || isRetiredNvidiaModel(config.model)) return inactiveModel(role, config?.model)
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
      const failure = error instanceof NvidiaError ? error : new NvidiaError('PROVIDER_ERROR')
      const details = failure.details ?? { reason: 'INVALID_OUTPUT' as const }
      const status = details.reason === 'MODEL_RETIRED' ? 'RETIRED' as const : failure.code
      return { role, model: config.model, configured: true, status, details, durationMs: Date.now() - start }
    }
  }))
}
