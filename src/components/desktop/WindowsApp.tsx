'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocale } from 'next-intl'
import { Download, Monitor, X } from 'lucide-react'
import { desktopCopy } from '@/lib/desktop-copy'

type Release = { available: boolean; version: string }
let releaseRequest: Promise<Release> | null = null
function getRelease() {
  if (!releaseRequest) releaseRequest = fetch('/api/desktop/release', { cache: 'no-store' }).then(async response => {
    if (!response.ok) throw Error('Release unavailable')
    const value = await response.json()
    if (typeof value.available !== 'boolean' || typeof value.version !== 'string') throw Error('Invalid release')
    return value as Release
  }).catch(error => { releaseRequest = null; throw error })
  return releaseRequest
}

export function WindowsApp({ variant = 'card', color = '#6b7280', hover = '#f2f2ef' }: { variant?: 'card' | 'menu'; color?: string; hover?: string }) {
  const copy = desktopCopy(useLocale())
  const [visible, setVisible] = useState(false)
  const [open, setOpen] = useState(false)
  const [release, setRelease] = useState<Release | null>(null)
  const [error, setError] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => { setVisible(!window.fakturoDesktop && /Windows NT/.test(navigator.userAgent)) }, [])
  useEffect(() => {
    if (!open) return
    const element = dialog.current
    element?.showModal()
    let active = true
    setError(false)
    void getRelease().then(value => { if (active) setRelease(value) }).catch(() => { if (active) setError(true) })
    return () => { active = false; element?.close() }
  }, [open])

  if (!visible) return null

  return <>
    {variant === 'menu' ? <button type="button" onClick={() => setOpen(true)} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors" style={{ color }} onMouseEnter={e => { e.currentTarget.style.background = hover }} onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
      <Monitor className="h-4 w-4 shrink-0" />{copy.sidebar}
    </button> : <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-green-100 bg-white px-5 py-4">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-green-50 text-green-700"><Monitor className="h-6 w-6" /></div>
      <div className="flex-1"><p className="text-sm font-semibold text-slate-900">{copy.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{copy.description}</p></div>
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"><Download className="h-4 w-4" />{copy.download}</button>
    </div>}
    {open && createPortal(<dialog ref={dialog} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={event => { if (event.target === event.currentTarget) setOpen(false) }} aria-labelledby="windows-app-title" className="w-[calc(100%-2rem)] max-w-lg rounded-3xl border border-slate-100 bg-white p-0 shadow-2xl backdrop:bg-slate-950/30 backdrop:backdrop-blur-sm">
      <div className="relative p-7 sm:p-9">
        <button type="button" autoFocus onClick={() => setOpen(false)} aria-label={copy.close} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-green-50 text-green-700"><Monitor className="h-8 w-8" /></div>
        <h2 id="windows-app-title" className="text-2xl font-semibold tracking-tight">{copy.title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">{copy.description}</p>
        <ol className="my-6 space-y-3 text-sm text-slate-600">{[copy.step1, copy.step2, copy.step3].map((step, i) => <li key={step} className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold">{i + 1}</span><span className="pt-0.5">{step}</span></li>)}</ol>
        {release?.available ? <a href="/api/desktop/download" download className="flex items-center justify-center gap-2 rounded-full bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"><Download className="h-4 w-4" />{copy.download}<span className="font-normal opacity-75">v{release.version}</span></a> : <p role="status" className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">{error ? copy.downloadError : release ? copy.unavailable : copy.checking}</p>}
        {error && <button type="button" className="mt-3 w-full text-sm font-medium text-green-700" onClick={() => { setError(false); void getRelease().then(setRelease).catch(() => setError(true)) }}>{copy.retry}</button>}
        <p className="mt-4 text-center text-xs leading-5 text-slate-400">{copy.requirements}</p>
      </div>
    </dialog>, document.body)}
  </>
}
