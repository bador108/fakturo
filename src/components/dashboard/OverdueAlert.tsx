'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { readDismissedOverdue, shouldShowOverdueAlert, writeDismissedOverdue } from '@/lib/invoices/overdue-dismissal'

interface Props {
  /** Hash ID uživatele — zavření platí jen pro tento účet v tomto prohlížeči. */
  scope: string
  overdueIds: string[]
  label: string
  showLabel: string
  dismissLabel: string
}

function storage() { try { return window.localStorage } catch { return null } }

export function OverdueAlert({ scope, overdueIds, label, showLabel, dismissLabel }: Props) {
  // Do načtení localStorage se nic nevykresluje, aby zavřené upozornění neproblikávalo.
  const [visible, setVisible] = useState(false)
  const key = overdueIds.join(',')

  useEffect(() => {
    setVisible(shouldShowOverdueAlert(overdueIds, readDismissedOverdue(scope, storage())))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, key])

  if (!visible) return null

  return (
    <div data-testid="overdue-alert" className="flex items-center gap-1 bg-red-50 border border-red-100 rounded-xl pl-4 pr-1.5">
      <Link href="/invoices?filter=overdue" className="flex min-w-0 flex-1 items-center gap-3 py-3 hover:opacity-80 transition">
        <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
        <span className="text-sm text-red-700 font-medium">{label}</span>
        <span className="ml-auto shrink-0 text-xs text-red-600">{showLabel}</span>
      </Link>
      <button
        type="button"
        onClick={() => { writeDismissedOverdue(scope, overdueIds, storage()); setVisible(false) }}
        aria-label={dismissLabel}
        title={dismissLabel}
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-red-500 hover:bg-red-100/70"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
