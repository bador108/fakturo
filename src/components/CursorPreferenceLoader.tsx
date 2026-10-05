'use client'

import { useEffect } from 'react'
import { applyCursorPreference, loadCursorPreference } from '@/lib/cursor'

/** Bez viditelného výstupu – při načtení stránky zapne vlastní kurzor, pokud si ho uživatel v Nastavení zapnul. */
export function CursorPreferenceLoader() {
  useEffect(() => {
    const { enabled, color, size } = loadCursorPreference()
    applyCursorPreference(enabled, color, size)
  }, [])

  return null
}
