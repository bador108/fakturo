'use client'

import { useEffect, useState } from 'react'

// Veřejné stránky běží bez Clerku. Jestli je návštěvník přihlášený, poznáme z cookie __client_uat,
// kterou Clerk nastavuje na doméně appky: 0 = odhlášený, jinak čas posledního přihlášení.
// Rozhoduje to jen o tom, jaký odkaz ukázat (Dashboard, nebo Přihlásit se) — přístup do appky
// dál hlídá middleware na serveru.
export function useSignedIn(): boolean {
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    const values = document.cookie.split('; ')
      .filter(c => /^__client_uat(_[^=]+)?=/.test(c))
      .map(c => Number(c.split('=')[1]))
    setSignedIn(values.some(v => v > 0))
  }, [])
  return signedIn
}
