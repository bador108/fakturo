'use client'

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'

type ToastKind = 'error' | 'success'
type ToastPlacement = 'top' | 'bottom'
interface ToastOptions {
  /** druhý, menší řádek (např. „2026-001 · Novák s.r.o.“) */
  detail?: string
  /** 'bottom' = dole u palce (potvrzení uložení); výchozí zůstává nahoře vpravo */
  placement?: ToastPlacement
}
interface ToastItem { id: number; kind: ToastKind; message: string; detail?: string; placement: ToastPlacement }

interface ToastContextValue {
  showError: (message: string, options?: ToastOptions) => void
  showSuccess: (message: string, options?: ToastOptions) => void
  clearKind: (kind: ToastKind) => void
}

export function withoutKind(toasts: ToastItem[], kind: ToastKind) {
  return toasts.filter(t => t.kind !== kind)
}

const ToastContext = createContext<ToastContextValue | null>(null)

let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const push = useCallback((kind: ToastKind, message: string, options?: ToastOptions) => {
    const id = nextId++
    setToasts(prev => [...prev, { id, kind, message, detail: options?.detail, placement: options?.placement ?? 'top' }])
    setTimeout(() => dismiss(id), 6000)
  }, [dismiss])

  const showError = useCallback((message: string, options?: ToastOptions) => push('error', message, options), [push])
  const showSuccess = useCallback((message: string, options?: ToastOptions) => push('success', message, options), [push])
  const clearKind = useCallback((kind: ToastKind) => {
    setToasts(prev => withoutKind(prev, kind))
  }, [])

  const renderToast = (t: ToastItem) => (
    <div
      key={t.id}
      role={t.kind === 'error' ? 'alert' : 'status'}
      data-testid={`toast-${t.kind}`}
      className={`flex items-start gap-3 rounded-xl border bg-white shadow-lg px-4 py-3.5 ${t.placement === 'bottom' ? 'animate-[cookie-in_0.25s_cubic-bezier(0.16,1,0.3,1)_both]' : 'animate-[toast-in_0.2s_cubic-bezier(0.16,1,0.3,1)_both]'} ${
        t.kind === 'error' ? 'border-red-100' : 'border-emerald-100'
      }`}
    >
      <div className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 ${t.kind === 'error' ? 'bg-red-50' : 'bg-emerald-50'}`}>
        {t.kind === 'error'
          ? <AlertCircle className="h-3.5 w-3.5 text-red-500" />
          : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm leading-snug ${t.detail ? 'font-medium text-slate-800' : 'text-slate-700'}`}>{t.message}</p>
        {t.detail && <p className="mt-0.5 truncate text-xs text-slate-500">{t.detail}</p>}
      </div>
      <button onClick={() => dismiss(t.id)} className="text-slate-300 hover:text-slate-600 shrink-0">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
  const top = toasts.filter(t => t.placement === 'top')
  const bottom = toasts.filter(t => t.placement === 'bottom')

  return (
    <ToastContext.Provider value={{ showError, showSuccess, clearKind }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm">
        {top.map(renderToast)}
      </div>
      {/* Nad plovoucím Faktíkem (48 px u spodního okraje), ať ho nepřekrývá */}
      <div className="fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[100] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm">
        {bottom.map(renderToast)}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast musí být použito uvnitř <ToastProvider>')
  return ctx
}
