'use client'

import { useState, useEffect, useCallback } from 'react'
import { useTranslations } from 'next-intl'
import { RefreshCw, Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { useFormat } from '@/components/i18n/AppCountry'
import { RecurringInvoiceForm } from '@/components/RecurringInvoiceForm'
import { ProUpsell } from '@/components/ProUpsell'
import { ErrorState, ListSkeleton } from '@/components/ui/states'
import { useToast } from '@/components/Toast'
import { useConfirmDialog } from '@/components/ui/confirm-dialog'
import type { RecurringInvoice } from '@/types'

interface Props {
  isProPlan: boolean
}

export function RecurringPageClient({ isProPlan }: Props) {
  const t = useTranslations('recurringList')
  const tr = useTranslations('recurringForm')
  const tc = useTranslations('common')
  const { showError } = useToast()
  const { confirmAction } = useConfirmDialog()
  const { date } = useFormat()
  const [items, setItems] = useState<RecurringInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)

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
    if (pendingId) return
    setPendingId(id)
    try {
      const res = await fetch(`/api/recurring/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !current }),
      })
      const updated = await res.json().catch(() => null)
      if (!res.ok || updated?.id !== id || typeof updated.is_active !== 'boolean') { showError(tc('error')); return }
      setItems(prev => prev.map(r => r.id === id ? { ...r, is_active: updated.is_active } : r))
    } catch { showError(tc('checkConnection')) }
    finally { setPendingId(null) }
  }

  async function deleteRecurring(id: string) {
    if (pendingId) return
    if (!await confirmAction({ title: t('deleteTitle'), description: t('deleteText'), confirmLabel: tc('delete'), tone: 'danger' })) return
    setPendingId(id)
    try {
      const res = await fetch(`/api/recurring/${id}`, { method: 'DELETE' })
      if (!res.ok) { showError(tc('error')); return }
      setItems(prev => prev.filter(r => r.id !== id))
    } catch { showError(tc('checkConnection')) }
    finally { setPendingId(null) }
  }

  if (!isProPlan) {
    return (
      <div className="space-y-6 max-w-page">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitle')}</p>
        </div>
        <ProUpsell
          title={t('title')}
          description={t('upsellText')}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitle')}</p>
        </div>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-brand-dark transition"
          >
            <Plus className="h-4 w-4" />
            {t('newTemplate')}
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
          <ErrorState title={t('loadFailed')} onRetry={load} />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
              <RefreshCw className="h-8 w-8 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">{t('empty')}</p>
            <p className="text-xs text-slate-400 mt-1 text-center max-w-xs">
              {t('emptyText')}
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
                    {r.client_name} · {tr(`recurrences.${r.recurrence}`)} · {t('next', { date: date(r.next_date) })}
                  </p>
                </div>
                <span className={`hidden sm:inline text-xs px-2.5 py-1 rounded-full font-medium ${r.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  {r.is_active ? t('active') : t('paused')}
                </span>
                <button
                  onClick={() => toggleActive(r.id, r.is_active)}
                  disabled={pendingId !== null}
                  className="text-slate-400 hover:text-brand transition"
                  title={r.is_active ? t('pause') : t('activate')}
                  aria-label={r.is_active ? t('pause') : t('activate')}
                >
                  {r.is_active ? <ToggleRight className="h-5 w-5 text-brand" /> : <ToggleLeft className="h-5 w-5" />}
                </button>
                <button
                  onClick={() => deleteRecurring(r.id)}
                  disabled={pendingId !== null}
                  className="text-slate-300 hover:text-red-500 transition"
                  title={t('delete')}
                  aria-label={t('delete')}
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
