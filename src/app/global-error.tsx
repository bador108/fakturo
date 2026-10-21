'use client'

import { ErrorRecovery } from '@/components/ErrorRecovery'

// Global errors replace the root layout, including html/body. No auth, fonts or
// translation provider is required to recover from a broken layout.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="cs"><body style={{ margin: 0 }}><ErrorRecovery reset={reset} /></body></html>
}
