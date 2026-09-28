'use client'

import { useState, useEffect, useCallback } from 'react'
import { RefreshCw, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { RecurringInvoiceForm } from '@/components/RecurringInvoiceForm'
import { ProUpsell } from '@/components/ProUpsell'
import { ErrorState, ListSkeleton } from '@/components/ui/states'
import type { RecurringInvoice } from '@/types'

const recurrenceLabel: Record<string, string> = {
  weekly: 'Týdně',
  monthly: 'Měsíčně',
  quarterly: 'Čtvrtletně',
  yearly: 'Ročně',
}

interface Props {
  isProPlan: boolean
}

export function RecurringPageClient({ isProPlan }: Props) {
  const [items, setItems] = useState<RecurringInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const load = useCallback(() => {
    if (!isProPlan) { setLoading(false); return }
    setLoading(true)
    setFailed(false)
    fetch('/api/recurring')
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => setItems(Array.isArray(d) ? d : []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [isProPlan])

  useEffect(() => { load() }, [load])

  async function toggleActive(id: string, current: boolean) {
    await fetch(`/api/recurring/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !current }),
    })
    setItems(prev => prev.map(r => r.id === id ? { ...r, is_active: !current } : r))
  }

  async function deleteRecurring(id: string) {
    if (!confirm('Opravdu smazat tuto opakující se šablonu?')) return
    await fetch(`/api/recurring/${id}`, { method: 'DELETE' })
    setItems(prev => prev.filter(r => r.id !== id))
  }

  if (!isProPlan) {
    return (
      <div className="space-y-6 max-w-page">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Opakující se faktury</h1>
          <p className="text-sm text-slate-400 mt-0.5">Automaticky generované faktury podle plánu</p>
        </div>
        <ProUpsell
          title="Opakující se faktury"
          description="Nastav šablonu jednou a Fakturo ji sám podle plánu vystaví a odešle klientovi — součást Pro plánu."
        />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Opakující se faktury</h1>
          <p className="text-sm text-slate-400 mt-0.5">Automaticky generované faktury podle plánu</p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-brand-dark transition"
          >
            <Plus className="h-4 w-4" />
            Nová šablona
          </button>
        )}
      </div>

      {showForm && (
        <RecurringInvoiceForm
          onCancel={() => setShowForm(false)}
          onCreated={created => { setItems(prev => [created, ...prev]); setShowForm(false) }}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <ListSkeleton rows={3} />
        ) : failed ? (
          <ErrorState title="Šablony se nepodařilo načíst" onRetry={load} />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
              <RefreshCw className="h-8 w-8 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">Žádné opakující se faktury</p>
            <p className="text-xs text-slate-400 mt-1 text-center max-w-xs">
              Vytvořte šablonu — Fakturo podle ní automaticky vystaví a odešle fakturu.
            </p>
          </div>
        ) : (
          <div className="stagger divide-y divide-slate-50">
            {items.map(r => (
              <div key={r.id} className="flex items-center gap-3 px-4 md:px-6 py-4">
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${r.is_active ? 'bg-brand-soft' : 'bg-slate-100'}`}>
                  <RefreshCw className={`h-4 w-4 ${r.is_active ? 'text-slate-600' : 'text-slate-300'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${r.is_active ? 'text-slate-800' : 'text-slate-400'} truncate`}>
                    {r.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {r.client_name} · {recurrenceLabel[r.recurrence]} · příští {formatDate(r.next_date)}
                  </p>
                </div>
                <span className={`hidden sm:inline text-xs px-2.5 py-1 rounded-full font-medium ${r.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  {r.is_active ? 'Aktivní' : 'Pozastaveno'}
                </span>
                <button
                  onClick={() => toggleActive(r.id, r.is_active)}
                  className="text-slate-400 hover:text-brand transition"
                  title={r.is_active ? 'Pozastavit' : 'Aktivovat'}
                >
                  {r.is_active ? <ToggleRight className="h-5 w-5 text-brand" /> : <ToggleLeft className="h-5 w-5" />}
                </button>
                <button
                  onClick={() => deleteRecurring(r.id)}
                  className="text-slate-300 hover:text-red-500 transition"
                  title="Smazat"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
