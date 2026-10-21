'use client'

import { useState } from 'react'
import { useLocale } from 'next-intl'
import { Monitor, ArrowUpRight, Loader2 } from 'lucide-react'
import { desktopCopy } from '@/lib/desktop-copy'
import { Link } from '@/i18n/navigation'

export function DesktopConnect({ state, publicKey, email }: { state: string; publicKey: string; email: string }) {
  const copy = desktopCopy(useLocale())
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [callback, setCallback] = useState<string | null>(null)
  const valid = /^[A-Za-z0-9_-]{43}$/.test(state) && /^B[A-Za-z0-9_-]{86}$/.test(publicKey)

  async function connect() {
    setBusy(true)
    setFailed(false)
    try {
      const response = await fetch('/api/desktop/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state, key: publicKey }), cache: 'no-store' })
      if (!response.ok) throw Error('Connection failed')
      const data = await response.json()
      if (typeof data.callback !== 'string' || !data.callback.startsWith('fakturo://auth?')) throw Error('Invalid callback')
      setCallback(data.callback)
      window.location.href = data.callback
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <Monitor className="h-9 w-9 text-green-700" aria-hidden />
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{copy.connectTitle}</h1>
      <p className="text-sm leading-6 text-slate-500">{valid ? copy.connectDescription : copy.invalid}</p>
      {valid && <p className="break-all rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium">{email}</p>}
      {failed && <p role="alert" className="text-sm text-red-600">{copy.failed}</p>}
      {callback ? <>
        <p role="status" className="text-sm text-green-700">{copy.connected}</p>
        <a href={callback} className="flex items-center justify-center gap-2 rounded-full bg-green-700 px-5 py-3 text-sm font-semibold text-white">{copy.reopen}<ArrowUpRight className="h-4 w-4" /></a>
      </> : valid && <button onClick={connect} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-green-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? copy.connecting : copy.connect}</button>}
      <Link href="/dashboard" className="block text-center text-sm text-slate-500 hover:text-slate-900">{copy.back}</Link>
    </div>
  )
}
