import { isRetiredNvidiaModel, nvidiaRoleConfig, nvidiaRoleModel, type NvidiaRole } from './config'
import { generateAction, AssistantError } from '../assistant/model'
import { productKnowledge, pricingKnowledge } from '../assistant/knowledge'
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
        const action = await generateAction({ ...config, provider: 'nvidia' }, [{ role: 'user', content: 'Čau vystavíš mi fakturu?' }], 'cs', { session: { authenticated: true }, product: productKnowledge('cs'), pricing: pricingKnowledge, knowledge: [] }, true)
        if (action.kind !== 'answer') throw new NvidiaError('PROVIDER_ERROR', { reason: 'INVALID_OUTPUT' })
      } else if (role === 'embedding') await embedNvidia(config, ['Fakturo invoice generator'], 'query')
      else if (role === 'rerank') await rerankNvidia(config, 'invoice', ['Fakturo creates invoices.', 'This document describes weather.'])
      else if (role === 'vision') await recognizeReceipt(config, image, 'image/png')
      else await parseDocumentLayout(config, image, 'image/png')
      return { role, model: config.model, configured: true, status: 'OK' as const, durationMs: Date.now() - start }
    } catch (error) {
      const failure = error instanceof NvidiaError || error instanceof AssistantError ? error : new NvidiaError('PROVIDER_ERROR')
      const details = failure.details ?? { reason: 'INVALID_OUTPUT' as const }
      const status = details.reason === 'MODEL_RETIRED' ? 'RETIRED' as const : ['NOT_READY','RATE_LIMIT'].includes(failure.code) ? failure.code as 'NOT_READY' | 'RATE_LIMIT' : 'PROVIDER_ERROR' as const
      return { role, model: config.model, configured: true, status, details, durationMs: Date.now() - start }
    }
  }))
}
