'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { readConversationScope } from '@/lib/assistant/session'

export function useAccountFormSession(scope: string | undefined, reset: () => void) {
  const [status, setStatus] = useState<'verifying' | 'ready' | 'unavailable' | 'changed'>('verifying')
  const statusRef = useRef(status)
  const resetRef = useRef(reset)
  resetRef.current = reset
  const generation = useRef(0)
  const currentScope = useRef(scope)
  currentScope.current = scope
  const verifiedScope = useRef<string | undefined>(undefined)
  const active = useRef(true)
  const request = useRef(0)
  const pending = useRef<Promise<boolean> | null>(null)
  const verify = useCallback((quiet = false, fresh = false): Promise<boolean> => {
    if (fresh) { request.current++; pending.current = null }
    if (pending.current) return pending.current
    const run = ++request.current
    if (!quiet || statusRef.current !== 'ready' || verifiedScope.current !== scope) {
      statusRef.current = 'verifying'
      setStatus('verifying')
    }
    pending.current = (async () => {
      try {
        const actual = await readConversationScope()
        if (run !== request.current || !active.current) return false
        if (!scope || actual !== scope) {
          verifiedScope.current = undefined
          generation.current++
          statusRef.current = 'changed'
          setStatus('changed')
          resetRef.current()
          return false
        }
        verifiedScope.current = scope
        statusRef.current = 'ready'
        setStatus('ready')
        return true
      } catch {
        if (run === request.current && active.current) { generation.current++; statusRef.current = 'unavailable'; setStatus('unavailable') }
        return false
      } finally { if (run === request.current) pending.current = null }
    })()
    return pending.current
  }, [scope])
  useEffect(() => {
    const requestCounter = request
    const leaseGeneration = generation
    const foreground = active
    foreground.current = document.visibilityState !== 'hidden'
    void verify(false, true)
    const hide = () => {
      foreground.current = false
      requestCounter.current++
      pending.current = null
      // Keep the last verified lease for the local-cache pagehide/unmount flush.
      // The rendered form stays hidden until a fresh foreground lookup succeeds.
      setStatus('verifying')
    }
    const show = () => {
      if (document.visibilityState !== 'visible') return
      foreground.current = true
      void verify(false, true)
    }
    const visibility = () => { if (document.visibilityState === 'hidden') hide(); else show() }
    window.addEventListener('blur', hide)
    window.addEventListener('pagehide', hide)
    window.addEventListener('focus', show)
    window.addEventListener('pageshow', show)
    document.addEventListener('visibilitychange', visibility)
    const timer = window.setInterval(() => { if (foreground.current && document.visibilityState === 'visible') void verify(true) }, 30_000)
    return () => {
      requestCounter.current++
      leaseGeneration.current++
      foreground.current = false
      pending.current = null
      clearInterval(timer)
      window.removeEventListener('blur', hide)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('focus', show)
      window.removeEventListener('pageshow', show)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [verify])
  const ready = useCallback(() => statusRef.current === 'ready' && verifiedScope.current === currentScope.current, [])
  // Writing an already verified account's local key needs no new read access.
  // This lease survives transient checks/outages so pagehide cannot lose edits.
  const canPersist = useCallback(() => !!verifiedScope.current && verifiedScope.current === currentScope.current, [])
  const effectiveStatus = status === 'ready' && verifiedScope.current !== scope ? 'verifying' : status
  return useMemo(() => ({ status: effectiveStatus, verify, generation, ready, canPersist }), [effectiveStatus, verify, ready, canPersist])
}
