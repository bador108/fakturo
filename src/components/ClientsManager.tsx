'use client'

import { useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Users, Plus, Pencil, Trash2, X, Search, Building2, Mail, Phone } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { useAppCountry } from '@/components/i18n/AppCountry'
import { useInvoiceCountry } from '@/components/invoice/useInvoiceCountry'
import { COUNTRY_CODES, getCountry } from '@/lib/countries'
import type { Client } from '@/types'
import { useToast } from '@/components/Toast'

interface ClientForm {
  name: string
  address: string
  city: string
  zip: string
  country: string
  ico: string
  dic: string
  email: string
  phone: string
  notes: string
}

const EMPTY: ClientForm = {
  name: '', address: '', city: '', zip: '', country: 'CZ',
  ico: '', dic: '', email: '', phone: '', notes: '',
}

export function ClientsManager({ initialClients }: { initialClients: Client[] }) {
  const t = useTranslations('clients')
  const tc = useTranslations('common')
  const { showError } = useToast()
  const locale = useLocale()
  const home = useAppCountry()
  const [clients, setClients] = useState<Client[]>(initialClients)
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<'add' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Client | null>(null)
  const [form, setForm] = useState<ClientForm>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [aresLoading, setAresLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  // Označení IČO/DIČ a ARES podle země klienta ve formuláři
  const { clientIds, client: clientCountry, regionName } = useInvoiceCountry(form.country, form.country)
  const countries = useMemo(
    () => [...COUNTRY_CODES].sort((a, b) => regionName(a).localeCompare(regionName(b), locale)),
    [regionName, locale],
  )
  // Popisek IČO na kartě podle země konkrétního klienta
  const companyIdOf = (c: Client) => (getCountry(c.country).locale === locale ? getCountry(c.country).companyIdLabel : clientIds.company)

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.ico ?? '').includes(search) ||
    (c.email ?? '').toLowerCase().includes(search.toLowerCase())
  )

  function openAdd() {
    setForm({ ...EMPTY, country: home.code })
    setEditing(null)
    setError('')
    setModal('add')
  }

  function openEdit(c: Client) {
    setForm({
      name: c.name, address: c.address ?? '', city: c.city ?? '',
      zip: c.zip ?? '', country: c.country ?? home.code, ico: c.ico ?? '',
      dic: c.dic ?? '', email: c.email ?? '', phone: c.phone ?? '',
      notes: c.notes ?? '',
    })
    setEditing(c)
    setModal('edit')
  }

  async function lookupAres() {
    if (!form.ico) return
    setAresLoading(true)
    try {
      const res = await fetch(`/api/ares?ico=${form.ico}`)
      if (!res.ok) return
      const d = await res.json()
      setForm(f => ({
        ...f,
        name: d.name ?? f.name,
        address: d.address ?? f.address,
        city: d.city ?? f.city,
        zip: d.zip ?? f.zip,
        dic: d.dic ?? f.dic,
      }))
    } finally {
      setAresLoading(false)
    }
  }

  async function save() {
    if (!form.name.trim()) return
    setSaving(true)
    setError('')
    try {
      if (modal === 'edit' && editing) {
        const res = await fetch(`/api/clients/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        if (!res.ok) { const d = await res.json().catch(() => null); setError(d?.error ?? t('saveFailed')); return }
        const updated = await res.json()
        setClients(cs => cs.map(c => c.id === editing.id ? updated : c))
      } else {
        const res = await fetch('/api/clients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        if (!res.ok) { const d = await res.json().catch(() => null); setError(d?.error ?? t('saveFailed')); return }
        const created = await res.json()
        setClients(cs => [...cs, created].sort((a, b) => a.name.localeCompare(b.name)))
      }
      setModal(null)
    } catch {
      setError(tc('checkConnection'))
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    if (deleting) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/clients/${id}`, { method: 'DELETE' })
      if (!res.ok) { showError(tc('error')); return }
      setClients(cs => cs.filter(c => c.id !== id))
      setDeleteId(null)
    } catch { showError(tc('checkConnection')) }
    finally { setDeleting(false) }
  }

  return (
    <div className="space-y-6 max-w-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('count', { count: clients.length })}</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-brand-dark transition shadow-sm"
        >
          <Plus className="h-4 w-4" />
          {t('new')}
        </button>
      </div>

      {/* Search */}
      {clients.length > 0 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('search')}
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft"
          />
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center py-20">
          <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
            <Users className="h-8 w-8 text-slate-300" />
          </div>
          <p className="text-sm font-medium text-slate-500">
            {search ? t('notFound') : t('empty')}
          </p>
          {!search && (
            <button onClick={openAdd} className="mt-4 text-sm text-brand hover:underline">
              {t('addFirst')}
            </button>
          )}
        </div>
      ) : (
        <div className="stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filtered.map(c => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md transition group">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 bg-brand-soft rounded-xl flex items-center justify-center shrink-0 text-brand font-bold text-sm">
                  {c.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => openEdit(c)}
                    className="p-1.5 text-slate-400 hover:text-brand hover:bg-brand-soft rounded-lg transition"
                    title={t('edit')} aria-label={t('edit')}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteId(c.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                    title={t('delete')} aria-label={t('delete')}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="font-medium text-slate-800 text-sm truncate">{c.name}</p>
              <div className="mt-1.5 space-y-1">
                {c.ico && (
                  <p className="text-xs text-slate-400 flex items-center gap-1">
                    <Building2 className="h-3 w-3 shrink-0" />{companyIdOf(c)} {c.ico}
                  </p>
                )}
                {c.email && (
                  <p className="text-xs text-slate-400 flex items-center gap-1 truncate">
                    <Mail className="h-3 w-3 shrink-0" />{c.email}
                  </p>
                )}
                {c.city && <p className="text-xs text-slate-400">{c.city}</p>}
              </div>
              <Link
                href={`/clients/${encodeURIComponent(c.name)}`}
                className="mt-3 inline-block text-xs font-medium text-brand hover:underline"
              >
                {t('invoices')}
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">
                {modal === 'edit' ? t('editTitle') : t('new')}
              </h2>
              <button onClick={() => setModal(null)} aria-label={tc('close')} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('name')}</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                  placeholder={t('namePlaceholder')}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('country')}</label>
                <select
                  value={form.country}
                  onChange={e => setForm(f => ({ ...f, country: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                >
                  {!(COUNTRY_CODES as readonly string[]).includes(form.country) && <option value={form.country}>{regionName(form.country)}</option>}
                  {countries.map(c => <option key={c} value={c}>{regionName(c)}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{clientIds.company}</label>
                  <input
                    value={form.ico}
                    onChange={e => setForm(f => ({ ...f, ico: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    placeholder="12345678"
                  />
                  {clientCountry.registry === 'ares' && (
                  <button
                    type="button"
                    onClick={lookupAres}
                    disabled={!form.ico || aresLoading}
                    className="mt-1 flex items-center gap-1 text-xs text-brand hover:underline disabled:opacity-40 disabled:no-underline"
                  >
                    <Search className="h-3 w-3" />
                    {aresLoading ? t('aresLoading') : t('aresLookup')}
                  </button>
                  )}
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{clientIds.vat ?? t('vatIdGeneric')}</label>
                  <input
                    value={form.dic}
                    onChange={e => setForm(f => ({ ...f, dic: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    placeholder={t('vatIdPlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('address')}</label>
                <input
                  value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                  placeholder={t('addressPlaceholder')}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{t('city')}</label>
                  <input
                    value={form.city}
                    onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    placeholder={t('cityPlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">{t('zip')}</label>
                  <input
                    value={form.zip}
                    onChange={e => setForm(f => ({ ...f, zip: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    placeholder={t('zipPlaceholder')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">
                    <Mail className="h-3 w-3 inline mr-1" />{t('email')}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    placeholder={t('emailPlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-500 mb-1 block">
                    <Phone className="h-3 w-3 inline mr-1" />{t('phone')}
                  </label>
                  <input
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft"
                    placeholder={t('phonePlaceholder')}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">{t('notes')}</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-soft resize-none"
                  placeholder={t('notesPlaceholder')}
                />
              </div>
            </div>

            {error && <p className="text-xs text-red-500 mt-3">{error}</p>}

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setModal(null)}
                className="flex-1 border border-slate-200 text-slate-600 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 transition"
              >
                {tc('cancel')}
              </button>
              <button
                onClick={save}
                disabled={saving || !form.name.trim()}
                className="flex-1 bg-brand text-white py-2.5 rounded-xl text-sm font-medium hover:bg-brand-dark transition disabled:opacity-50"
              >
                {saving ? t('saving') : modal === 'edit' ? t('saveChanges') : t('add')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-slate-900 mb-2">{t('deleteTitle')}</h3>
            <p className="text-sm text-slate-500 mb-5">{t('deleteText')}</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-xl text-sm hover:bg-slate-50 transition">{tc('cancel')}</button>
              <button onClick={() => remove(deleteId)} disabled={deleting} className="flex-1 bg-red-500 text-white py-2 rounded-xl text-sm hover:bg-red-600 transition disabled:opacity-50">{t('delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
