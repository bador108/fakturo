import type { BlogToolId } from '@/lib/blog/types'
import { InvoiceChecker } from './InvoiceChecker'
import { LatePaymentCalculator } from './LatePaymentCalculator'
import { VatThresholdWatcher } from './VatThresholdWatcher'

export function BlogTool({ id }: { id: BlogToolId }) {
  switch (id) {
    case 'invoice-checker':
      return <InvoiceChecker />
    case 'late-payment':
      return <LatePaymentCalculator />
    case 'vat-threshold':
      return <VatThresholdWatcher />
  }
}
