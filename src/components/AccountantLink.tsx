'use client'

import { useState } from 'react'
import { Link2 } from 'lucide-react'
import { useConfirmDialog } from '@/components/ui/confirm-dialog'

type Labels = { title: string; text: string; create: string; renew: string; revoke: string; copy: string; copied: string; copyTitle: string
  revokeTitle: string; revokeText: string; keep: string; renewTitle: string; renewText: string }

/** Sdílený odkaz pro účetní: vytvořit, zkopírovat, vyměnit za nový nebo zrušit. */
export function AccountantLink({ initialToken, baseUrl, labels }: { initialToken: string | null; baseUrl: string; labels: Labels }) {
  const [token, setToken] = useState(initialToken)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const { askText, confirmAction } = useConfirmDialog()
  const url = token ? `${baseUrl}/ucetni/${token}` : ''

  async function call(method: 'POST' | 'DELETE') {
    // Zrušení i výměna odkazu jsou nevratné: starý odkaz přestane fungovat. První vytvoření se nepotvrzuje.
    if (token && method === 'DELETE' && !await confirmAction({ title: labels.revokeTitle, description: labels.revokeText, confirmLabel: labels.revoke, cancelLabel: labels.keep, tone: 'danger' })) return
    if (token && method === 'POST' && !await confirmAction({ title: labels.renewTitle, description: labels.renewText, confirmLabel: labels.renew, tone: 'danger' })) return
    setBusy(true)
    try {
      const res = await fetch('/api/accountant-link', { method })
      if (!res.ok) return
      setToken(method === 'POST' ? (await res.json()).token : null)
      setCopied(false)
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      if (await askText({ title: labels.copyTitle, defaultValue: url, copy: true }) !== null) setCopied(true)
    }
  }

  const button = 'inline-flex items-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium px-3.5 py-1.5 rounded-lg transition shadow-sm disabled:opacity-50'

  return (
    <div className="mt-5">
      <p className="text-sm font-medium text-slate-900">{labels.title}</p>
      <p className="mt-0.5 text-sm text-slate-500">{labels.text}</p>
      {token ? (
        <div className="mt-3 space-y-2">
          <input readOnly value={url} onFocus={e => e.target.select()} aria-label={labels.title} className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={button}>{copied ? labels.copied : labels.copy}</button>
            <button type="button" onClick={() => call('POST')} disabled={busy} className={button}>{labels.renew}</button>
            <button type="button" onClick={() => call('DELETE')} disabled={busy} className={`${button} text-red-600`}>{labels.revoke}</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => call('POST')} disabled={busy} className={`${button} mt-3`}>
          <Link2 className="h-4 w-4 text-slate-500" />
          {labels.create}
        </button>
      )}
    </div>
  )
}
