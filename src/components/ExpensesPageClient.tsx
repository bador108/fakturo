'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Receipt, Plus, Trash2, X, Sparkles, Camera, Paperclip, Pencil, Mail } from 'lucide-react'
import { useFormat } from '@/components/i18n/AppCountry'
import { readReceiptFile } from '@/lib/receiptOcr'
import { receiptVisionCopy } from '@/lib/ai/receipt-copy'
import { browserFormStorage, clearFormCache, formFingerprint, readFormCache, sanitizeExpenseWorkspace, saveFormCache, type ExpenseWorkspace } from '@/lib/forms/form-cache'
import { useAccountFormSession } from '@/lib/forms/use-account-form-session'
import { formDraftCopy } from '@/lib/forms/form-copy'
import { LocalDraftNotice, type LocalDraftNoticeState } from '@/components/forms/LocalDraftNotice'
import type { AssistantLocale } from '@/lib/assistant/types'
import { CopyButton } from '@/components/CopyButton'
import { useConfirmDialog } from '@/components/ui/confirm-dialog'
import { ProUpsell } from '@/components/ProUpsell'
import { ErrorState, ListSkeleton } from '@/components/ui/states'
import type { Expense, ExpenseCategory, Currency } from '@/types'

const CATEGORY_KEYS = ['kancelar', 'cestovne', 'software', 'hardware', 'marketing', 'ostatni'] as const
const CURRENCIES: Currency[] = ['CZK', 'EUR', 'USD', 'GBP', 'PLN']

// Kategorie jsou jen štítek — jedna neutrální barva, barevný akcent patří hlavní akci.
const CATEGORY_CHIP = 'bg-slate-100 text-slate-600'

const today = new Date().toISOString().slice(0, 10)

const emptyForm = {
  date: today, vendor: '', description: '', amount: '', currency: 'CZK' as Currency,
  category: 'ostatni' as ExpenseCategory, vat_claimable: false,
}

// Fotky z mobilu mají klidně 5–12 MB — před nahráním je zmenšíme, ať je to rychlé i na datech.
async function shrinkImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/heic' || file.type === 'image/heif') return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], 'uctenka.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}

export function ExpensesPageClient({ isPaidPlan, accountScope }: { isPaidPlan: boolean; accountScope: string }) {
  const t = useTranslations('expenses')
  const locale = useLocale() as AssistantLocale
  const visionCopy = receiptVisionCopy(locale)
  const tCat = useTranslations('expenseCategories')
  const tc = useTranslations('common')
  const { confirmAction } = useConfirmDialog()
  const { money, date, country } = useFormat()
  const categories = CATEGORY_KEYS.map(key => ({ key: key as ExpenseCategory, label: tCat(key) }))
  // Nový výdaj v domácí měně uživatele
  const blankForm = useMemo(() => ({ ...emptyForm, currency: country.currency }), [country.currency])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [receiptFile, setReceiptFile] = useState<File | null>(null)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const [ocr, setOcr] = useState<{ state: 'idle' | 'reading' | 'done' | 'failed'; progress: number }>({ state: 'idle', progress: 0 })
  const ocrRun = useRef(0)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(() => ({ ...emptyForm, currency: country.currency }))
  const [saving, setSaving] = useState(false)
  const [quickText, setQuickText] = useState('')
  const [parsing, setParsing] = useState(false)
  const [parseNote, setParseNote] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [inboxAddress, setInboxAddress] = useState<string | null>(null)

  const [editBase, setEditBase] = useState('')
  const [receiptReselect, setReceiptReselect] = useState(false)
  const [draftNotice, setDraftNotice] = useState<LocalDraftNoticeState>(null)
  const cacheInitialized = useRef(false)
  const savingComplete = useRef(false)
  const savingLock = useRef(false)
  const parsingLock = useRef(false)
  const persistenceGeneration = useRef(0)
  const workRun = useRef(0)
  const expensesVersion = useRef(0)
  const persisted = useRef<string | null>(null)
  const session = useAccountFormSession(accountScope, () => {
    clearFormCache(browserFormStorage(), accountScope, 'expense:workspace')
    clearFormCache(browserFormStorage(), accountScope, `expense:${editingId ?? 'new'}`)
    workRun.current++
    ocrRun.current++
    setForm(blankForm)
    setExpenses([])
    setInboxAddress(null)
    setQuickText('')
    setShowForm(false)
    setEditingId(null)
    setReceiptFile(null)
    setReceiptReselect(false)
    setDraftNotice(null)
    cacheInitialized.current = false
  })
  const workspace: ExpenseWorkspace = useMemo(() => ({ form, quickText, showForm, editingId, editBase, receiptAttached: !!receiptFile || receiptReselect }), [form, quickText, showForm, editingId, editBase, receiptFile, receiptReselect])
  const latestWorkspace = useRef(workspace)
  latestWorkspace.current = workspace
  const fingerprintExpense = useCallback((expense: Expense) => formFingerprint({ date: expense.date, vendor: expense.vendor ?? '', description: expense.description ?? '', amount: Number(expense.amount) > 0 ? String(expense.amount) : '', currency: expense.currency, category: expense.category, vat_claimable: Boolean(expense.vat_claimable), updated_at: expense.updated_at }), [])
  const restoreWorkspace = useCallback((value: ExpenseWorkspace) => {
    workRun.current++
    ocrRun.current++
    setForm(value.form)
    setQuickText(value.quickText)
    setShowForm(value.showForm)
    setEditingId(value.editingId)
    setEditBase(value.editBase)
    setReceiptFile(null)
    setReceiptReselect(value.receiptAttached)
    setParseNote(null)
    setDraftNotice('restored')
  }, [])
  const persist = useCallback((value: ExpenseWorkspace) => {
    if (!isPaidPlan || !session.canPersist() || !cacheInitialized.current || savingComplete.current) return false
    const original = expenses.find(row => row.id === value.editingId)
    const baseForm = original ? { date: original.date, vendor: original.vendor ?? '', description: original.description ?? '', amount: Number(original.amount) > 0 ? String(original.amount) : '', currency: original.currency, category: original.category, vat_claimable: Boolean(original.vat_claimable) } : blankForm
    const meaningful = !!value.quickText || value.receiptAttached || formFingerprint(value.form) !== formFingerprint(baseForm)
    if (!meaningful) {
      if (persisted.current !== null) {
        clearFormCache(browserFormStorage(), accountScope, 'expense:workspace')
        clearFormCache(browserFormStorage(), accountScope, `expense:${value.editingId ?? 'new'}`)
        persisted.current = null
        if (draftNotice === 'saved' || draftNotice === 'restored') setDraftNotice(null)
      }
      return true
    }
    const fingerprint = formFingerprint(value)
    if (fingerprint === persisted.current) return true
    const storage = browserFormStorage()
    const saved = saveFormCache(storage, accountScope, 'expense:workspace', '', value, sanitizeExpenseWorkspace)
      && saveFormCache(storage, accountScope, `expense:${value.editingId ?? 'new'}`, value.editBase, value, sanitizeExpenseWorkspace)
    if (saved) persisted.current = fingerprint
    // Persist also flushes from effect cleanup. An unchanged notice must not
    // schedule another update on every keystroke.
    const nextNotice = saved ? draftNotice === 'restored' ? 'restored' : 'saved' : 'unavailable'
    if (nextNotice !== draftNotice) setDraftNotice(nextNotice)
    return saved
  }, [accountScope, isPaidPlan, session, expenses, blankForm, draftNotice])

  useEffect(() => {
    if (session.status !== 'ready' || !isPaidPlan || loading || failed || cacheInitialized.current) return
    cacheInitialized.current = true
    const cached = readFormCache(browserFormStorage(), accountScope, 'expense:workspace', '', sanitizeExpenseWorkspace)
    if (!cached || cached.state !== 'restored') return
    if (cached.value.editingId) {
      const expense = expenses.find(row => row.id === cached.value.editingId)
      if (!expense || cached.value.editBase !== fingerprintExpense(expense)) {
        clearFormCache(browserFormStorage(), accountScope, 'expense:workspace')
        clearFormCache(browserFormStorage(), accountScope, `expense:${cached.value.editingId}`)
        setDraftNotice('conflict')
        return
      }
    }
    restoreWorkspace(cached.value)
    persisted.current = formFingerprint(cached.value)
  }, [session.status, isPaidPlan, loading, failed, accountScope, expenses, fingerprintExpense, restoreWorkspace])

  useEffect(() => {
    if (session.status !== 'ready' || !cacheInitialized.current) return
    const epoch = persistenceGeneration.current
    const flush = () => { if (epoch === persistenceGeneration.current) persist(latestWorkspace.current) }
    const timer = window.setTimeout(flush, 300)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', flush)
    return () => { clearTimeout(timer); window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', flush); flush() }
  }, [workspace, persist, session.status])

  function discardLocalDraft() {
    persistenceGeneration.current++
    clearFormCache(browserFormStorage(), accountScope, 'expense:workspace')
    clearFormCache(browserFormStorage(), accountScope, `expense:${editingId ?? 'new'}`)
    workRun.current++
    clearReceipt()
    const expense = expenses.find(row => row.id === editingId)
    const reset = expense ? { date: expense.date, vendor: expense.vendor ?? '', description: expense.description ?? '', amount: Number(expense.amount) > 0 ? String(expense.amount) : '', currency: expense.currency as Currency, category: expense.category, vat_claimable: Boolean(expense.vat_claimable) } : blankForm
    setForm(reset)
    setQuickText('')
    setReceiptReselect(false)
    setDraftNotice(null)
    persisted.current = formFingerprint({ form: reset, quickText: '', showForm, editingId, editBase, receiptAttached: false })
  }

  function openNew() {
    persist(workspace)
    const cached = readFormCache(browserFormStorage(), accountScope, 'expense:new', '', sanitizeExpenseWorkspace)
    if (cached?.state === 'restored' && !cached.value.editingId) restoreWorkspace({ ...cached.value, showForm: true })
    else {
      workRun.current++
      clearReceipt()
      setEditingId(null)
      setEditBase('')
      setForm(blankForm)
      setReceiptReselect(false)
      setShowForm(true)
      setDraftNotice(null)
    }
    savingComplete.current = false
    persisted.current = null
  }

  // Chyba se ukáže jen při prvním načtení — obnovování na pozadí potichu zkusí příště znovu.
  const loadExpenses = useCallback(async (initial = false) => {
    if (initial) { setLoading(true); setFailed(false) }
    const generation = session.generation.current
    const version = expensesVersion.current
    try {
      const res = await fetch('/api/expenses')
      if (!res.ok) throw new Error(String(res.status))
      const d = await res.json()
      if (session.ready() && generation === session.generation.current && version === expensesVersion.current && Array.isArray(d)) setExpenses(d)
    } catch {
      if (initial && session.ready()) setFailed(true)
    }
    if (initial && session.ready()) setLoading(false)
  }, [session])

  useEffect(() => {
    if (!isPaidPlan) { setLoading(false); return }
    if (session.status !== 'ready') return
    const initial = !cacheInitialized.current
    void loadExpenses(initial)
  }, [isPaidPlan, loadExpenses, session.status])

  // Výdaje z e-mailu přibývají na pozadí, proto se seznam obnoví při návratu na kartu a každých 20 s.
  useEffect(() => {
    if (!isPaidPlan || session.status !== 'ready') return
    const refresh = () => { if (document.visibilityState === 'visible') loadExpenses() }
    const timer = setInterval(refresh, 20000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [isPaidPlan, loadExpenses, session.status])

  useEffect(() => {
    if (!receiptFile || !receiptFile.type.startsWith('image/')) { setReceiptPreview(null); return }
    const url = URL.createObjectURL(receiptFile)
    setReceiptPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [receiptFile])

  useEffect(() => {
    if (!isPaidPlan || session.status !== 'ready') return
    let active = true
    fetch('/api/expenses/inbox')
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (active && session.ready() && d?.address) setInboxAddress(d.address) })
      .catch(() => {})
    return () => { active = false }
  }, [isPaidPlan, session])

  async function regenerateInbox() {
    if (!await session.verify()) return
    const generation = session.generation.current
    if (!await confirmAction({ title: t('regenerateTitle'), description: t('regenerateText'), confirmLabel: t('regenerate'), tone: 'danger' })) return
    const res = await fetch('/api/expenses/inbox', { method: 'POST' })
    const d = await res.json().catch(() => null)
    if (session.ready() && generation === session.generation.current && res.ok && d?.address) setInboxAddress(d.address)
  }

  function openEdit(e: Expense) {
    persist(workspace)
    const base = fingerprintExpense(e)
    const cached = readFormCache(browserFormStorage(), accountScope, `expense:${e.id}`, base, sanitizeExpenseWorkspace)
    savingComplete.current = false
    persisted.current = null
    if (cached?.state === 'restored' && cached.value.editingId === e.id) { restoreWorkspace({ ...cached.value, showForm: true }); return }
    workRun.current++
    clearReceipt()
    setEditingId(e.id)
    setEditBase(base)
    setForm({
      date: e.date, vendor: e.vendor ?? '', description: e.description ?? '', amount: Number(e.amount) > 0 ? String(e.amount) : '',
      currency: e.currency as Currency, category: e.category, vat_claimable: Boolean(e.vat_claimable),
    })
    setReceiptReselect(false)
    setDraftNotice(cached?.state === 'conflict' ? 'conflict' : null)
    setParseNote(null)
    setShowForm(true)
  }

  async function confirmExpense(id: string) {
    if (!await session.verify()) return
    const generation = session.generation.current
    const res = await fetch(`/api/expenses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ needs_review: false }),
    })
    if (session.ready() && generation === session.generation.current && res.ok) { expensesVersion.current++; setExpenses(prev => prev.map(e => (e.id === id ? { ...e, needs_review: false } : e))) }
  }

  function clearReceipt() {
    ocrRun.current++
    setReceiptFile(null)
    setOcr({ state: 'idle', progress: 0 })
  }

  function closeForm() {
    workRun.current++
    setShowForm(false)
    setParseNote(null)
    clearReceipt()
    if (receiptFile && !savingComplete.current) setReceiptReselect(true)
  }

  // NVIDIA vision with a local Tesseract fallback. The form explains where the photo goes.
  // Vyplní jen pole, která uživatel ještě sám nezměnil.
  async function readReceipt(file: File, layout = false) {
    const run = ++ocrRun.current
    setOcr({ state: 'reading', progress: 0 })
    try {
      const p = await readReceiptFile(file, progress => {
        if (ocrRun.current === run) setOcr({ state: 'reading', progress })
      }, layout)
      if (ocrRun.current !== run || !session.ready()) return

      setForm(f => ({
        ...f,
        vendor: f.vendor || p.vendor || '',
        amount: f.amount || (p.amount !== null ? String(p.amount) : ''),
        date: f.date === today && p.date ? p.date : f.date,
        currency: p.currencyDetected !== false && f.currency === country.currency ? p.currency : f.currency,
        category: f.category === 'ostatni' ? (p.category as ExpenseCategory) : f.category,
      }))
      setOcr({ state: p.amount === null && !p.vendor ? 'failed' : 'done', progress: 1 })
    } catch {
      if (ocrRun.current === run) setOcr({ state: 'failed', progress: 0 })
    }
  }

  // Stejné čtení pro fotku, která už je uložená (přišla e-mailem). Co uživatel mezitím sám změnil, se nepřepisuje;
  // dodavatel z e-mailu je jen odesílatel zprávy, takže ho nahradí ten z účtenky.
  async function readStoredReceipt(e: Expense, layout = false) {
    const run = ++ocrRun.current
    setOcr({ state: 'reading', progress: 0 })
    try {
      const res = await fetch(`/api/expenses/${e.id}/receipt`)
      const blob = res.ok ? await res.blob() : null
      if (ocrRun.current !== run || !session.ready()) return
      if (!blob || !blob.type.startsWith('image/') || /hei[cf]/.test(blob.type)) {
        if (ocrRun.current === run) setOcr({ state: 'idle', progress: 0 })
        return
      }
      const p = await readReceiptFile(new File([blob], 'uctenka', { type: blob.type }), progress => {
        if (ocrRun.current === run) setOcr({ state: 'reading', progress })
      }, layout)
      if (ocrRun.current !== run || !session.ready()) return

      setForm(f => ({
        ...f,
        vendor: f.vendor === (e.vendor ?? '') ? (p.vendor ?? f.vendor) : f.vendor,
        amount: f.amount || (p.amount !== null ? String(p.amount) : ''),
        date: f.date === e.date && p.date ? p.date : f.date,
        currency: p.currencyDetected !== false && f.currency === e.currency ? p.currency : f.currency,
        category: f.category === 'ostatni' ? (p.category as ExpenseCategory) : f.category,
      }))
      setOcr({ state: p.amount === null && !p.vendor ? 'failed' : 'done', progress: 1 })
    } catch {
      if (ocrRun.current === run) setOcr({ state: 'failed', progress: 0 })
    }
  }

  function onReceiptPicked(file: File | null) {
    setReceiptFile(file)
    if (file) setReceiptReselect(false)
    if (!file) { clearReceipt(); return }
    setOcr({ state: 'idle', progress: 0 })
  }

  async function saveExpense() {
    if (!form.vendor || !form.amount || savingLock.current) return
    savingLock.current = true
    if (!await session.verify()) { savingLock.current = false; return }
    const generation = session.generation.current
    const run = workRun.current
    setSaving(true)
    const saved = () => {
      savingComplete.current = true
      expensesVersion.current++
      clearFormCache(browserFormStorage(), accountScope, 'expense:workspace')
      clearFormCache(browserFormStorage(), accountScope, `expense:${editingId ?? 'new'}`)
      setDraftNotice(null)
      setReceiptReselect(false)
      setQuickText('')
    }
    try {
      if (editingId) {
        const res = await fetch(`/api/expenses/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, amount: Number(form.amount), needs_review: false }),
        })
        const updated = await res.json()
        if (!res.ok) {
          setParseNote(updated.error ?? t('saveFailed'))
          return
        }
        if (!session.ready() || generation !== session.generation.current || run !== workRun.current) return
        saved()
        setExpenses(prev => prev.map(e => (e.id === editingId ? updated : e)))
        closeForm()
        setEditingId(null)
        setEditBase('')
        setForm(blankForm)
        return
      }

      let receiptPath: string | null = null
      if (receiptFile) {
        const fd = new FormData()
        fd.append('file', await shrinkImage(receiptFile))
        const up = await fetch('/api/expenses/receipt', { method: 'POST', body: fd })
        const upData = await up.json().catch(() => ({}))
        if (!up.ok) {
          setParseNote(upData.error ?? t('uploadFailed'))
          return
        }
        receiptPath = upData.path as string
      }

      if (!session.ready() || generation !== session.generation.current || run !== workRun.current) return
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, amount: Number(form.amount), receipt_url: receiptPath }),
      })
      const data = await res.json()
      if (!res.ok) {
        setParseNote(data.error ?? t('saveFailed'))
        return
      }
      if (!session.ready() || generation !== session.generation.current || run !== workRun.current) return
      saved()
      setExpenses(prev => [data, ...prev])
      closeForm()
      setForm(blankForm)
    } catch {
      if (session.ready()) setParseNote(t('saveFailed'))
    } finally {
      savingLock.current = false
      setSaving(false)
    }
  }

  async function parseQuickEntry() {
    if (!quickText.trim() || parsingLock.current) return
    parsingLock.current = true
    if (!await session.verify()) { parsingLock.current = false; return }
    savingComplete.current = false
    const run = ++workRun.current
    const generation = session.generation.current
    const typedText = quickText
    setParsing(true)
    setParseNote(null)
    try {
      const res = await fetch('/api/expenses/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: quickText }),
      })
      if (!res.ok) {
        setParseNote(t('parseFailed'))
        setShowForm(true)
        return
      }
      const parsed = await res.json() as {
        amount: number | null; currency: Currency; date: string; category: ExpenseCategory; vendor: string; description: string
      }
      if (!session.ready() || run !== workRun.current || generation !== session.generation.current) return
      setForm(f => ({
        ...f,
        date: f.date === today ? parsed.date : f.date,
        vendor: f.vendor || parsed.vendor,
        description: f.description || parsed.description,
        amount: f.amount || (parsed.amount !== null ? String(parsed.amount) : ''),
        currency: f.currency === country.currency ? parsed.currency : f.currency,
        category: f.category === 'ostatni' ? parsed.category : f.category,
      }))
      setParseNote(parsed.amount === null ? t('amountMissing') : null)
      setShowForm(true)
      setQuickText(current => current === typedText ? '' : current)
    } catch {
      if (session.ready() && run === workRun.current) setParseNote(t('parseFailed'))
    } finally {
      parsingLock.current = false
      setParsing(false)
    }
  }

  async function deleteExpense(id: string) {
    if (!await session.verify()) return
    const generation = session.generation.current
    const response = await fetch(`/api/expenses/${id}`, { method: 'DELETE' })
    if (!response.ok || !session.ready() || generation !== session.generation.current) return
    clearFormCache(browserFormStorage(), accountScope, `expense:${id}`)
    expensesVersion.current++
    setExpenses(prev => prev.filter(e => e.id !== id))
  }

  const totalByCurrency = expenses.reduce((acc, e) => {
    acc[e.currency] = (acc[e.currency] ?? 0) + Number(e.amount)
    return acc
  }, {} as Record<string, number>)

  if (!isPaidPlan) {
    return (
      <div className="space-y-6 max-w-page">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitle')}</p>
        </div>
        <ProUpsell
          title={t('upsellTitle')}
          description={t('upsellText')}
          minPlan="start"
        />
      </div>
    )
  }

  if (session.status !== 'ready') {
    const copy = formDraftCopy(locale)
    return <div role="status" className="rounded-2xl border border-slate-100 bg-white p-6 text-sm text-slate-600">{session.status === 'changed' ? copy.accountChanged : session.status === 'unavailable' ? copy.unavailable : copy.verifying}</div>
  }

  return (
    <div className="space-y-6 max-w-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{t('title')}</h1>
          <p className="text-sm text-slate-400 mt-0.5">{t('subtitle')}</p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 bg-brand text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-brand-dark transition shadow-sm shadow-brand-soft"
        >
          <Plus className="h-4 w-4" />
          {t('add')}
        </button>
      </div>

      {!showForm && <LocalDraftNotice locale={locale} state={draftNotice} onDiscard={discardLocalDraft} receipt={receiptReselect} />}

      {/* Na širokém monitoru e-mailová schránka a rychlé zadání vedle sebe. */}
      <div className={`grid grid-cols-1 gap-4 ${inboxAddress ? 'lg:grid-cols-2 lg:items-start' : ''}`}>
      {/* E-mailem */}
      {inboxAddress && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-brand" />
            <p className="text-sm font-medium text-slate-700">{t('byEmail')}</p>
          </div>
          <p className="text-xs text-slate-400">
            {t('byEmailText')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-sm text-slate-800 break-all">{inboxAddress}</code>
            <CopyButton value={inboxAddress} />
            <button onClick={regenerateInbox} className="text-xs text-slate-400 hover:text-slate-700 transition">{t('regenerate')}</button>
          </div>
        </div>
      )}

      {/* Quick entry */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand" />
          <p className="text-sm font-medium text-slate-700">{t('quick')}</p>
        </div>
        <p className="text-xs text-slate-400">{t('quickText')}</p>
        <div className="flex gap-2">
          <textarea
            value={quickText}
            onChange={e => { savingComplete.current = false; setQuickText(e.target.value) }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                parseQuickEntry()
              }
            }}
            rows={1}
            placeholder={t('quickPlaceholder')}
            className="flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <button
            onClick={parseQuickEntry}
            disabled={!quickText.trim() || parsing}
            className="px-4 py-2 text-sm bg-slate-900 text-white rounded-lg hover:bg-slate-700 transition disabled:opacity-50 font-medium shrink-0"
          >
            {parsing ? t('parsing') : t('parse')}
          </button>
        </div>
      </div>
      </div>

      {/* Totals */}
      {expenses.length > 0 && (
        <div className="flex gap-3 flex-wrap">
          {Object.entries(totalByCurrency).map(([cur, total]) => (
            <div key={cur} className="bg-white rounded-xl border border-slate-100 shadow-sm px-4 py-3">
              <p className="text-xs text-slate-400">{t('totalIn', { currency: cur })}</p>
              <p className="text-lg font-bold text-slate-900">{money(total, cur)}</p>
            </div>
          ))}
        </div>
      )}

      {/* Add form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">{editingId ? t('edit') : t('add')}</h3>
              <button onClick={closeForm} aria-label={tc('close')} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>

            <LocalDraftNotice locale={locale} state={draftNotice} onDiscard={discardLocalDraft} receipt={!!receiptFile || receiptReselect} />

            {parseNote && (
              <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">{parseNote}</p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('date')}</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('category')}</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as ExpenseCategory }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                  {categories.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('vendor')}</label>
              <input value={form.vendor} onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))}
                placeholder={t('vendorPlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('description')}</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder={t('descriptionPlaceholder')}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('amount')}</label>
                <input type="number" min={0} step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('currency')}</label>
                <select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value as Currency }))}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand">
                  {[country.currency, ...CURRENCIES.filter(c => c !== country.currency)].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="checkbox" checked={form.vat_claimable} onChange={e => setForm(f => ({ ...f, vat_claimable: e.target.checked }))}
                className="rounded border-slate-300 text-brand" />
              {t('vatClaimable')}
            </label>

            {!editingId && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{t('receipt')}</label>
              {receiptFile ? (
                <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                  {receiptPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={receiptPreview} alt={t('receiptPreview')} className="h-14 w-14 rounded-md object-cover" />
                  ) : (
                    <div className="h-14 w-14 rounded-md bg-slate-50 flex items-center justify-center">
                      <Paperclip className="h-5 w-5 text-slate-400" />
                    </div>
                  )}
                  <p className="flex-1 min-w-0 text-sm text-slate-600 truncate">{receiptFile.name}</p>
                  <button type="button" onClick={clearReceipt} className="text-slate-400 hover:text-red-400 shrink-0" aria-label={t('removeReceipt')}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-600 cursor-pointer hover:bg-slate-50 transition">
                  <Camera className="h-4 w-4" />
                  {t('pickReceipt')}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={e => onReceiptPicked(e.target.files?.[0] ?? null)}
                  />
                </label>
              )}
            </div>
            )}

            {((receiptFile?.type.startsWith('image/') && !/^image\/hei[cf]$/.test(receiptFile.type)) || (editingId && expenses.some(e => e.id === editingId && e.receipt_url && !/\.(pdf|heic|heif)(?:\?|$)/i.test(e.receipt_url)))) && (
              <div className="space-y-2">
                <p className="text-xs text-slate-500">{visionCopy.notice}</p>
                <button type="button" disabled={ocr.state === 'reading'} className="text-sm font-medium text-brand disabled:opacity-50" onClick={() => {
                  if (receiptFile) void readReceipt(receiptFile)
                  else { const expense = expenses.find(e => e.id === editingId); if (expense) void readStoredReceipt(expense) }
                }}>{visionCopy.read}</button>
                <button type="button" disabled={ocr.state === 'reading'} className="block text-sm font-medium text-brand disabled:opacity-50" onClick={() => {
                  if (receiptFile) void readReceipt(receiptFile, true)
                  else { const expense = expenses.find(e => e.id === editingId); if (expense) void readStoredReceipt(expense, true) }
                }}>{visionCopy.readLayout}</button>
              </div>
            )}
            {ocr.state === 'reading' && (
              <p className="text-xs text-slate-500">
                {t('ocrReading')}{ocr.progress > 0 ? ` ${Math.round(ocr.progress * 100)} %` : ''}
              </p>
            )}
            {ocr.state === 'done' && (
              <p className="text-xs text-emerald-600">{t('ocrDone')}</p>
            )}
            {ocr.state === 'failed' && (
              <p className="text-xs text-amber-600">{t('ocrFailed')}</p>
            )}

            <div className="flex gap-2 justify-end pt-2">
              <button onClick={closeForm} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg transition">{tc('cancel')}</button>
              <button onClick={saveExpense} disabled={!form.vendor || !form.amount || saving}
                className="px-4 py-2 text-sm bg-brand text-white rounded-lg hover:bg-brand-dark transition disabled:opacity-50 font-medium">
                {saving ? t('saving') : t('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <ListSkeleton rows={5} />
        ) : failed ? (
          <ErrorState title={t('loadFailed')} onRetry={() => loadExpenses(true)} />
        ) : expenses.length === 0 ? (
          <div className="flex flex-col items-center py-20">
            <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
              <Receipt className="h-8 w-8 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">{t('empty')}</p>
            <p className="text-xs text-slate-400 mt-1">{t('emptyText')}</p>
          </div>
        ) : (
          <div className="stagger divide-y divide-slate-50">
            {expenses.map(e => (
              <div key={e.id} className="flex items-center gap-3 px-4 md:px-6 py-4 hover:bg-slate-50/50 group">
                <div className="h-9 w-9 bg-slate-50 rounded-xl flex items-center justify-center shrink-0">
                  <Receipt className="h-4 w-4 text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 text-sm truncate">{e.vendor}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">
                    {date(e.date)}{e.description ? ` · ${e.description}` : ''}
                  </p>
                </div>
                <span className={`hidden sm:inline text-xs px-2.5 py-1 rounded-full font-medium ${CATEGORY_CHIP}`}>
                  {categories.find(c => c.key === e.category)?.label ?? e.category}
                </span>
                {e.vat_claimable && (
                  <span className="hidden sm:inline text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 font-medium">{t('vatBadge')}</span>
                )}
                {e.needs_review && (
                  <button
                    onClick={() => confirmExpense(e.id)}
                    title={t('fromEmailTitle')}
                    className="hidden sm:inline text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-medium hover:bg-amber-100 transition shrink-0"
                  >
                    {t('fromEmail')}
                  </button>
                )}
                {e.receipt_url && (
                  <a
                    href={`/api/expenses/${e.id}/receipt`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={t('showReceipt')}
                    aria-label={t('showReceipt')}
                    className="text-slate-400 hover:text-brand transition shrink-0"
                  >
                    <Paperclip className="h-4 w-4" />
                  </a>
                )}
                <span className="font-semibold text-slate-800 text-sm shrink-0 text-right tabular-nums">
                  {money(e.amount, e.currency)}
                </span>
                <button onClick={() => openEdit(e)} aria-label={t('edit')} className="text-slate-300 hover:text-brand transition opacity-0 group-hover:opacity-100 shrink-0">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => deleteExpense(e.id)} aria-label={t('delete')} className="text-slate-300 hover:text-red-400 transition opacity-0 group-hover:opacity-100 shrink-0">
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
