'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Lock, CheckCircle2, RotateCcw, FilePen, Ban, Receipt } from 'lucide-react'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/Toast'
import { useConfirmDialog } from '@/components/ui/confirm-dialog'
import type { InvoiceStatus, InvoiceType } from '@/types'

interface Props {
  invoiceId: string
  status: InvoiceStatus
  invoiceType: InvoiceType
  vatPayer: boolean
}

type Action = 'paid' | 'unpaid' | 'storno' | 'oprava' | 'ddpp'

/** Vystavený doklad se nemění: místo editace nabídne zaplaceno/nezaplaceno, opravný doklad, storno a DDPP. */
export function InvoiceLockBanner({ invoiceId, status, invoiceType, vatPayer }: Props) {
  const t = useTranslations('invoiceForm')
  const router = useRouter()
  const { showError } = useToast()
  const { confirmAction } = useConfirmDialog()
  const [busy, setBusy] = useState<Action | null>(null)
  const cancelled = status === 'cancelled'
  const correctable = !cancelled && (invoiceType === 'faktura' || invoiceType === 'ddpp')
  const canDdpp = invoiceType === 'zalohova' && vatPayer && status === 'paid'

  async function run(action: Action) {
    if (action === 'storno' && !await confirmAction({
      title: t('lock.stornoTitle'),
      description: t('lock.stornoText'),
      confirmLabel: t('lock.stornoAction'),
      cancelLabel: t('lock.stornoDismiss'),
      tone: 'danger',
    })) return
    setBusy(action)
    try {
      const res = action === 'paid' || action === 'unpaid'
        ? await fetch(`/api/invoices/${invoiceId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: action === 'paid' ? 'paid' : 'sent' }),
          })
        : await fetch(`/api/invoices/${invoiceId}/${action === 'ddpp' ? 'ddpp' : 'correction'}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind: action }),
          })
      const data = await res.json().catch(() => null)
      if (!res.ok) { showError(data?.error ?? t('saveFailed')); return }
      // Nový doklad (storno, oprava, DDPP) se rovnou otevře, změna stavu jen obnoví stránku
      if (data?.id && data.id !== invoiceId) router.push(`/invoices/${data.id}`)
      else router.refresh()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-sm text-slate-600">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        {t(cancelled ? 'lock.cancelled' : 'lock.text')}
      </p>
      <div className="flex flex-wrap gap-2">
        {/* DDPP sám dokládá přijatou platbu — zaplacenost se u něj neřeší */}
        {status === 'sent' && invoiceType !== 'ddpp' && (
          <Button variant="secondary" size="sm" onClick={() => run('paid')} loading={busy === 'paid'}>
            <CheckCircle2 className="h-4 w-4" />{t('lock.markPaid')}
          </Button>
        )}
        {status === 'paid' && (
          <Button variant="secondary" size="sm" onClick={() => run('unpaid')} loading={busy === 'unpaid'}>
            <RotateCcw className="h-4 w-4" />{t('lock.markUnpaid')}
          </Button>
        )}
        {canDdpp && (
          <Button variant="secondary" size="sm" onClick={() => run('ddpp')} loading={busy === 'ddpp'}>
            <Receipt className="h-4 w-4" />{t('lock.ddpp')}
          </Button>
        )}
        {correctable && (
          <>
            <Button variant="secondary" size="sm" onClick={() => run('oprava')} loading={busy === 'oprava'}>
              <FilePen className="h-4 w-4" />{t('lock.correction')}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => run('storno')} loading={busy === 'storno'}>
              <Ban className="h-4 w-4" />{t('lock.storno')}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
