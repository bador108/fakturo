'use client'

import { useState } from 'react'
import type { ModelCheck } from '@/lib/ai/diagnostics'

const labels = { chat: 'Chat a návrhy faktur', vision: 'Čtení fotografií dokladů', embedding: 'Vyhledávání podle významu', rerank: 'Řazení nalezených podkladů', parse: 'Struktura složitých dokladů' }
const statusText = { READY: 'Připraveno ke kontrole', OK: 'Spojení funguje', NOT_READY: 'Chybí klíč nebo přístup k modelu', RETIRED: 'Model byl vyřazen z API; nevolá se', RATE_LIMIT: 'Vyčerpaný limit poskytovatele', PROVIDER_ERROR: 'Volání modelu selhalo' }
const reasons = { HTTP_ERROR: 'NVIDIA vrátila chybu HTTP', MODEL_RETIRED: 'NVIDIA již tento model přes dané API neposkytuje', TIMEOUT: 'NVIDIA nestihla odpovědět v časovém limitu', NETWORK_ERROR: 'Nepodařilo se navázat spojení s NVIDIA', INVALID_RESPONSE: 'NVIDIA vrátila neplatnou odpověď', INCOMPLETE_OUTPUT: 'Odpověď byla uříznutá limitem výstupních tokenů', INVALID_OUTPUT: 'Model nevrátil požadované platné údaje' }

export function AiDiagnostics({ initial }: { initial: ModelCheck[] }) {
  const [models, setModels] = useState(initial)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  async function check() {
    setLoading(true); setMessage('')
    try {
      const response = await fetch('/api/assistant/diagnostics', { method: 'POST' })
      const result = await response.json()
      if (!response.ok || !Array.isArray(result.models)) throw new Error(result.code ?? 'PROVIDER_ERROR')
      setModels(result.models)
      setMessage(result.quota === 'OK' ? 'Kontrola limitů v Supabase funguje.' : result.quota === 'MIGRATION_REQUIRED' ? 'V Supabase chybí funkce limitů. Spusť supabase/migration16.sql.' : 'Kontrola limitů v Supabase nefunguje. Ověř přístup databáze a migraci 16.')
    } catch (error) { setMessage(error instanceof Error ? `Kontrola se nezdařila: ${error.message}` : 'Kontrola se nezdařila.') }
    finally { setLoading(false) }
  }
  return <div className="space-y-5">
    <div className="space-y-3">{models.map(model => <div key={model.role} className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="font-medium text-slate-900">{labels[model.role]}</p>
      <p className="mt-1 break-all text-xs text-slate-500">{model.model || 'NVIDIA_API_KEY není nastavený'}</p>
      <p className={`mt-2 text-sm ${model.status === 'OK' ? 'text-emerald-700' : model.status === 'READY' ? 'text-slate-500' : 'text-amber-700'}`}>{statusText[model.status]}</p>
      {model.details && <p className="mt-1 text-xs text-slate-600">{model.details.reason ? reasons[model.details.reason] : 'Chyba připojení'}{model.details.httpStatus ? ` ${model.details.httpStatus}` : ''}.</p>}
      {typeof model.durationMs === 'number' && <p className="mt-1 text-xs text-slate-500">Doba kontroly: {(model.durationMs / 1000).toFixed(1)} s</p>}
    </div>)}</div>
    <p className="text-sm text-slate-500">Kontrola pošle zkušební texty a ukázkový doklad aktivním modelům NVIDIA. Vyřazené modely přeskočí. Neposílá zákaznická data. Použije několik API volání.</p>
    <button type="button" onClick={check} disabled={loading} className="rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50">{loading ? 'Ověřuji připojení…' : 'Ověřit připojení modelů'}</button>
    {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
  </div>
}
