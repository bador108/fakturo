'use client'

import { ErrorRecovery } from '@/components/ErrorRecovery'

// The passthrough root layout has no document tags; the locale layout owns them.
// A failed locale layout therefore needs a complete document at this boundary.
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <html lang="cs"><body style={{ margin: 0 }}><ErrorRecovery reset={reset} /></body></html>
}
