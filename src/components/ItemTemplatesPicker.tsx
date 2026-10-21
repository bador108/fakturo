'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Bookmark, Plus, Trash2, X, Check } from 'lucide-react'
import { useFormat } from '@/components/i18n/AppCountry'
import type { ItemTemplate, InvoiceItemDraft } from '@/types'
import { Skeleton } from '@/components/ui/states'
import { useToast } from '@/components/Toast'

interface Props {
  onAdd: (item: InvoiceItemDraft) => void
  currentItems?: InvoiceItemDraft[]
  // Sazba DPH pro vloženou položku (podle země dodavatele na faktuře)
  defaultVatRate: number
}

export function ItemTemplatesPicker({ onAdd, currentItems, defaultVatRate }: Props) {
  const t = useTranslations('itemTemplates')
  const tc = useTranslations('common')
  const { showError } = useToast()
  const defaultUnit = useTranslations('invoiceForm')('defaultUnit')
  const { money } = useFormat()
  const [open, setOpen] = useState(false)
  const [templates, setTemplates] = useState<ItemTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showSaveForm, setShowSaveForm] = useState(false)
  const [saveForm, setSaveForm] = useState({ name: '', description: '', unit: defaultUnit, unit_price: '' })

  useEffect(() => {
    if (!open) return
    setLoading(true)
    fetch('/api/item-templates')
      .then(r => { if (!r.ok) throw new Error('LOAD_FAILED'); return r.json() })
      .then(d => setTemplates(Array.isArray(d) ? d : []))
      .catch(() => showError(tc('error')))
      .finally(() => setLoading(false))
  }, [open, showError, tc])

  async function deleteTemplate(id: string) {
    if (deletingId) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/item-templates/${id}`, { method: 'DELETE' })
      if (!res.ok) { showError(tc('error')); return }
      setTemplates(list => list.filter(x => x.id !== id))
    } catch { showError(tc('checkConnection')) }
    finally { setDeletingId(null) }
  }

  async function saveTemplate() {
    if (!saveForm.name || !saveForm.description) return
    setSaving(true)
    try {
      const res = await fetch('/api/item-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: saveForm.name,
          description: saveForm.description,
          unit: saveForm.unit,
          unit_price: parseFloat(saveForm.unit_price) || 0,
        }),
      })
      if (res.ok) {
        const created = await res.json()
        setTemplates(prev => [created, ...prev])
        setSaveForm({ name: '', description: '', unit: defaultUnit, unit_price: '' })
        setShowSaveForm(false)
      } else showError(tc('error'))
    } catch {
      showError(tc('checkConnection'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs text-brand hover:text-brand-dark border border-brand-soft hover:border-brand-soft bg-brand-soft hover:bg-brand-soft rounded-lg px-2.5 py-1.5 transition"
      >
        <Bookmark className="h-3.5 w-3.5" />
        {t('button')}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-slate-800">{t('title')}</h3>
              <button onClick={() => setOpen(false)} aria-label={tc('close')} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="px-4"><div role="status" className="space-y-2 py-2">{[0, 1, 2].map(i => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}<span className="sr-only">{tc('loading')}</span></div></div>
              ) : templates.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  <Bookmark className="h-8 w-8 text-slate-200 mx-auto mb-2" />
                  {t('emptyShort')}
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {templates.map(tpl => (
                    <div key={tpl.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{tpl.name}</p>
                        <p className="text-xs text-slate-400 truncate">{tpl.description} · {t('perUnit', { price: money(tpl.unit_price), unit: tpl.unit })}</p>
                      </div>
                      <button
                        onClick={() => {
                          onAdd({ description: tpl.description, quantity: 1, unit: tpl.unit, unit_price: tpl.unit_price, vat_rate: defaultVatRate })
                          setOpen(false)
                        }}
                        aria-label={t('insert')}
                        className="h-7 w-7 rounded-lg bg-brand hover:bg-brand-dark flex items-center justify-center text-white shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deleteTemplate(tpl.id)}
                        disabled={deletingId !== null}
                        aria-label={t('remove')}
                        className="h-7 w-7 rounded-lg hover:bg-red-50 flex items-center justify-center text-slate-300 hover:text-red-400 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Save current items as templates */}
            {currentItems && currentItems.length > 0 && (
              <div className="border-t border-slate-100 px-5 py-3">
                {!showSaveForm ? (
                  <button
                    onClick={() => {
                      if (currentItems[0]) {
                        setSaveForm({
                          name: currentItems[0].description.slice(0, 30) || t('newTemplate'),
                          description: currentItems[0].description,
                          unit: currentItems[0].unit,
                          unit_price: String(currentItems[0].unit_price),
                        })
                      }
                      setShowSaveForm(true)
                    }}
                    className="text-xs text-brand hover:underline"
                  >
                    {t('saveFirst')}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-600">{t('saveAs')}</p>
                    <input
                      placeholder={t('name')}
                      value={saveForm.name}
                      onChange={e => setSaveForm(f => ({ ...f, name: e.target.value }))}
                      className="w-full text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={saveTemplate}
                        disabled={saving || !saveForm.name}
                        className="flex items-center gap-1 text-xs bg-brand hover:bg-brand-dark disabled:opacity-50 text-white px-3 py-1.5 rounded-lg"
                      >
                        <Check className="h-3 w-3" />
                        {saving ? t('saving') : t('save')}
                      </button>
                      <button onClick={() => setShowSaveForm(false)} className="text-xs text-slate-400 hover:text-slate-600 px-2">
                        {tc('cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="px-5 py-3 border-t border-slate-100">
              <button onClick={() => setOpen(false)} className="text-sm text-slate-400 hover:text-slate-600 w-full text-center">
                {tc('close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
