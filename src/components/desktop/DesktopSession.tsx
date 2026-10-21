'use client'

import { useEffect, useRef, useState } from 'react'
import { useAuth, useClerk } from '@clerk/nextjs'
import { useLocale } from 'next-intl'
import { Monitor, Loader2 } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { desktopCopy } from '@/lib/desktop-copy'

export function DesktopSession({ callback = false }: { callback?: boolean }) {
  const { isLoaded, isSignedIn } = useAuth()
  const clerk = useClerk()
  const router = useRouter()
  const copy = desktopCopy(useLocale())
  const started = useRef(false)
  const [desktop, setDesktop] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState(false)

  async function signIn() {
    setError(false)
    try { await window.fakturoDesktop?.signIn(); setWaiting(true) }
    catch { setError(true) }
  }

  useEffect(() => {
    setDesktop(!!window.fakturoDesktop)
    if (!isLoaded) return
    if (isSignedIn) { router.replace('/dashboard'); return }
    if (started.current || !window.fakturoDesktop) return
    started.current = true
    if (!callback) return
    void (async () => {
      try {
        const ticket = await window.fakturoDesktop?.consumeTicket()
        if (!ticket) throw Error('Expired connection')
        // The legacy API returns the attempt directly, including its session ID.
        const attempt = await clerk.client.signIn.create({ strategy: 'ticket', ticket })
        if (attempt.status !== 'complete' || !attempt.createdSessionId) throw Error('Incomplete sign-in')
        await clerk.setActive({ session: attempt.createdSessionId })
        window.location.replace('/dashboard')
      } catch { setError(true) }
    })()
  }, [isLoaded, isSignedIn, callback, clerk, router])

  return (
    <div className="space-y-5">
      <Monitor className="h-9 w-9 text-green-700" aria-hidden />
      <h1 className="text-2xl font-semibold tracking-tight">{callback && !error ? copy.signingIn : copy.startTitle}</h1>
      <p className="text-sm leading-6 text-slate-500">{!isLoaded ? copy.signingIn : !desktop ? copy.browserOnly : waiting ? copy.waiting : copy.startDescription}</p>
      {(!isLoaded || (callback && !error)) && <Loader2 className="h-5 w-5 animate-spin text-green-700" aria-label={copy.signingIn} />}
      {error && <p role="alert" className="text-sm text-red-600">{copy.failed}</p>}
      {desktop && isLoaded && (!callback || error) && <button onClick={signIn} className="w-full rounded-full bg-green-700 px-5 py-3 text-sm font-semibold text-white">{waiting ? copy.retry : copy.signIn}</button>}
    </div>
  )
}
