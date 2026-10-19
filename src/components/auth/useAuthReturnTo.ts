'use client'

import { useEffect, useState } from 'react'
import { safeAuthReturnTo } from '@/lib/auth/return-to'

export function useAuthReturnTo(): string | null {
  const [target, setTarget] = useState<string | null>(null)
  useEffect(() => { setTarget(safeAuthReturnTo(new URLSearchParams(window.location.search).get('returnTo'))) }, [])
  return target
}
