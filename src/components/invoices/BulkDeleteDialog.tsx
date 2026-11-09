'use client'

import { useEffect, useRef } from 'react'
import { Loader2, Trash2 } from 'lucide-react'

interface Props {
  open: boolean
  busy: boolean
  title: string
  body: string
  cancelLabel: string
  confirmLabel: string
  onCancel: () => void
  onConfirm: () => void
}

// Potvrzení hromadného smazání. Nativní <dialog>: fokus, Esc a překrytí řeší prohlížeč.
export function BulkDeleteDialog({ open, busy, title, body, cancelLabel, confirmLabel, onCancel, onConfirm }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      onCancel={event => { event.preventDefault(); if (!busy) onCancel() }}
      onClick={event => { if (event.target === event.currentTarget && !busy) onCancel() }}
      aria-labelledby="bulk-delete-title"
      aria-describedby="bulk-delete-body"
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-100 bg-white p-0 shadow-2xl backdrop:bg-slate-950/30"
    >
      <div className="p-6">
        <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600"><Trash2 className="h-5 w-5" /></div>
        <h2 id="bulk-delete-title" className="text-lg font-semibold text-slate-900">{title}</h2>
        <p id="bulk-delete-body" className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" autoFocus disabled={busy} onClick={onCancel} className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            {cancelLabel}
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
