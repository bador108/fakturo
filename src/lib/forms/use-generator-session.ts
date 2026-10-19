'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { readConversationScope } from '@/lib/assistant/session'

// The public generator can also be opened while signed in. Keep its local drafts
// isolated from another account on the same browser, and fail closed on outages.
export function useGeneratorSession(onAccountChanged: () => void) {
  const [scope, setScope] = useState<string | null | undefined>(undefined)
  const [status, setStatus] = useState<'verifying' | 'ready' | 'unavailable'>('verifying')
  const current = useRef<string | null | undefined>(undefined)
  const reset = useRef(onAccountChanged)
  reset.current = onAccountChanged
  const pending = useRef<Promise<string | null> | null>(null)
  const active = useRef(false)
  const foreground = useRef(true)
  const epoch = useRef(0)
  const invalidate = useCallback(() => {
    epoch.current++
    pending.current = null
    if (active.current) setStatus('verifying')
  }, [])
  const verify = useCallback((quiet = false) => {
    if (pending.current) return pending.current
    const run = epoch.current
    if (!quiet || current.current === undefined) setStatus('verifying')
    pending.current = readConversationScope().then(actual => {
      // A request from before blur, hidden, unmount or a strict-effect remount
      // cannot restore its old identity into the current page lifecycle.
      if (!active.current || run !== epoch.current) throw new Error('STALE_SESSION_CHECK')
      if (current.current !== undefined && current.current !== actual) reset.current()
      current.current = actual
      setScope(actual)
      setStatus('ready')
      return actual
    }).catch(error => {
      if (active.current && run === epoch.current) setStatus('unavailable')
      throw error
    }).finally(() => {
      if (run === epoch.current) pending.current = null
    })
    return pending.current
  }, [])
  useEffect(() => {
    active.current = true
    const resume = () => {
      if (document.visibilityState !== 'visible') return
      foreground.current = true
      invalidate()
      void verify().catch(() => {})
    }
    const suspend = () => {
      foreground.current = false
      invalidate()
    }
    const visibility = () => { if (document.visibilityState === 'visible') resume(); else suspend() }
    invalidate()
    if (document.visibilityState === 'visible') void verify().catch(() => {})
    window.addEventListener('focus', resume)
    window.addEventListener('pageshow', resume)
    window.addEventListener('blur', suspend)
    document.addEventListener('visibilitychange', visibility)
    const timer = window.setInterval(() => {
      if (foreground.current && document.visibilityState === 'visible') void verify(true).catch(() => {})
    }, 30_000)
    return () => {
      active.current = false
      invalidate()
      clearInterval(timer)
      window.removeEventListener('focus', resume)
      window.removeEventListener('pageshow', resume)
      window.removeEventListener('blur', suspend)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [invalidate, verify])
  return { scope, status, verify }
}
