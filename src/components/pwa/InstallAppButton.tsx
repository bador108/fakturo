'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Download, Share, X } from 'lucide-react'
import { INSTALL_READY, clearInstallPrompt, getInstallPrompt, isIosSafari, isStandalone } from './installPrompt'

// Tlačítko „Nainstalovat appku“ v sidebaru. Ukáže se jen tam, kde instalace jde a appka ještě
// nainstalovaná není: Chrome/Edge otevřou systémový dialog, na iPhonu ukážeme dva kroky ze Safari.
export function InstallAppButton({ color, hover }: { color: string; hover: string }) {
  const t = useTranslations('install')
  const tc = useTranslations('common')
  const [mode, setMode] = useState<'hidden' | 'prompt' | 'ios'>('hidden')
  const [iosHelp, setIosHelp] = useState(false)

  useEffect(() => {
    if (isStandalone() || window.fakturoDesktop || /Windows NT/.test(navigator.userAgent)) return
    const update = () => setMode(getInstallPrompt() ? 'prompt' : isIosSafari() ? 'ios' : 'hidden')
    update()
    window.addEventListener(INSTALL_READY, update)
    return () => window.removeEventListener(INSTALL_READY, update)
  }, [])

  if (mode === 'hidden') return null

  async function install() {
    if (mode === 'ios') { setIosHelp(v => !v); return }
    const prompt = getInstallPrompt()
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    clearInstallPrompt()
    if (outcome === 'accepted') setMode('hidden')
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={install}
        aria-expanded={mode === 'ios' ? iosHelp : undefined}
        className="flex w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 active:scale-[0.98]"
        style={{ height: 40, color }}
        onMouseEnter={e => { e.currentTarget.style.background = hover }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
      >
        <Download className="h-4 w-4 shrink-0" />
        {t('button')}
      </button>
      {iosHelp && (
        <div role="dialog" aria-label={t('howTo')}
          className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-[0_4px_12px_rgba(15,23,42,0.05),0_24px_48px_-12px_rgba(15,23,42,0.18)] animate-[picker-in_0.2s_cubic-bezier(0.16,1,0.3,1)_both]">
          <button type="button" onClick={() => setIosHelp(false)} aria-label={tc('close')} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
          <p className="font-semibold text-slate-900">{t('title')}</p>
          <ol className="mt-2 space-y-1.5 text-slate-600">
            <li className="flex items-center gap-1.5">{t.rich('step1', { share: () => <Share className="h-4 w-4 text-slate-900" aria-label={t('share')} /> })}</li>
            <li>{t('step2')}</li>
          </ol>
        </div>
      )}
    </div>
  )
}
