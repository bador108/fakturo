'use client'

import { useState, useEffect } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, Trash2, Bookmark } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useFormat } from '@/components/i18n/AppCountry'
import type { ItemTemplate } from '@/types'
import { Skeleton } from '@/components/ui/states'
import { useToast } from '@/components/Toast'

export function ItemTemplatesManager() {
  const t = useTranslations('itemTemplates')
  const tc = useTranslations('common')
  const { showError } = useToast()
  const defaultUnit = useTranslations('invoiceForm')('defaultUnit')
  const { money } = useFormat()
  const [templates, setTemplates] = useState<ItemTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', description: '', unit: defaultUnit, unit_price: '' })

  useEffect(() => {
    fetch('/api/item-templates')
      .then(r => { if (!r.ok) throw new Error('LOAD_FAILED'); return r.json() })
      .then(d => setTemplates(Array.isArray(d) ? d : []))
      .catch(() => showError(tc('error')))
      .finally(() => setLoading(false))
  }, [showError, tc])

  function setField(key: keyof typeof form, val: string) {
    setForm(f => ({ ...f, [key]: val }))
  }

  async function save() {
    if (!form.name || !form.description) return
    setSaving(true)
    try {
      const res = await fetch('/api/item-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          unit: form.unit,
          unit_price: parseFloat(form.unit_price) || 0,
        }),
      })
      if (res.ok) {
        const created = await res.json()
        setTemplates(prev => [created, ...prev])
        setForm({ name: '', description: '', unit: defaultUnit, unit_price: '' })
        setShowForm(false)
      } else showError(tc('error'))
    } catch {
      showError(tc('checkConnection'))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (deletingId) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/item-templates/${id}`, { method: 'DELETE' })
      if (!res.ok) { showError(tc('error')); return }
      setTemplates(list => list.filter(x => x.id !== id))
    } catch { showError(tc('checkConnection')) }
    finally { setDeletingId(null) }
  }

  if (loading) return <div role="status" className="space-y-2 py-2">{[0, 1, 2].map(i => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}<span className="sr-only">{tc('loading')}</span></div>

  return (
    <div className="space-y-3">
      {templates.length === 0 && !showForm && (
        <div className="text-center py-8 text-sm text-slate-400">
          <Bookmark className="h-8 w-8 text-slate-200 mx-auto mb-2" />
          {t('empty')}
        </div>
      )}

      {templates.map(tpl => (
        <div key={tpl.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="h-8 w-8 bg-brand-soft rounded-lg flex items-center justify-center shrink-0">
            <Bookmark className="h-3.5 w-3.5 text-brand" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">{tpl.name}</p>
            <p className="text-xs text-slate-400 truncate">{tpl.description} · {t('perUnit', { price: money(tpl.unit_price), unit: tpl.unit })}</p>
          </div>
          <span className="text-sm font-semibold text-slate-700 tabular-nums">
            {money(tpl.unit_price)}
          </span>
          <button onClick={() => remove(tpl.id)} disabled={deletingId !== null} aria-label={t('remove')} className="p-1.5 text-slate-300 hover:text-red-400 transition disabled:opacity-50">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      {showForm ? (
        <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
          <p className="text-sm font-medium text-slate-700">{t('newTemplate')}</p>
          <Input label={t('name')} value={form.name} onChange={e => setField('name', e.target.value)} placeholder={t('namePlaceholder')} />
          <Input label={t('description')} value={form.description} onChange={e => setField('description', e.target.value)} placeholder={t('descriptionPlaceholder')} />
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('unit')} value={form.unit} onChange={e => setField('unit', e.target.value)} placeholder={t('unitPlaceholder')} />
            <Input label={t('price')} type="number" value={form.unit_price} onChange={e => setField('unit_price', e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button onClick={save} loading={saving} disabled={!form.name || !form.description}>{t('addTemplate')}</Button>
            <Button variant="secondary" onClick={() => setShowForm(false)}>{tc('cancel')}</Button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 text-sm text-brand hover:text-brand-dark border-2 border-dashed border-brand-soft hover:border-brand-soft rounded-xl px-4 py-3 w-full transition"
        >
          <Plus className="h-4 w-4" />
          {t('addItemTemplate')}
        </button>
      )}
    </div>
  )
}
