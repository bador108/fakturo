import { createHash } from 'node:crypto'
import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase'
import { generateInvoiceNumber } from '@/lib/utils'
import { InvoiceForm } from '@/components/invoice/InvoiceForm'
import { getEffectivePlan } from '@/lib/stripe'
import { isInvoiceTransferId } from '@/lib/auth/return-to'

export default async function NewInvoicePage({ searchParams: searchParamsPromise }: { searchParams: Promise<{ generatorTransfer?: string | string[] }> }) {
  const searchParams = await searchParamsPromise
  const { userId } = await auth()
  if (!userId) return null

  const db = createServiceClient()

  // Get last invoice number to determine the next one
  const [{ data: lastInvoice }, { data: profile }, { data: user }] = await Promise.all([
    db.from('invoices').select('invoice_number').eq('user_id', userId).is('import_source', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    db.from('sender_profiles').select('*').eq('user_id', userId).eq('is_default', true).single(),
    db.from('users').select('plan, email').eq('id', userId).single(),
  ])

  const nextNumber = generateInvoiceNumber(lastInvoice?.invoice_number)
  const plan = getEffectivePlan(user?.plan ?? 'free', user?.email)

  const defaultValues = profile
    ? {
        sender_name: profile.name,
        sender_address: profile.address ?? '',
        sender_city: profile.city ?? '',
        sender_zip: profile.zip ?? '',
        sender_country: profile.country,
        sender_ico: profile.ico ?? '',
        sender_dic: profile.dic ?? '',
        sender_bank: profile.bank_account ?? '',
        sender_iban: profile.iban ?? '',
        sender_email: profile.email ?? '',
        sender_phone: profile.phone ?? '',
        sender_logo_url: profile.logo_url ?? '',
        sender_business_registry: profile.business_registry ?? '',
        sender_web: profile.web ?? '',
        accent_color: profile.accent_color ?? '#0c0c0e',
      }
    : {}

  return (
    <InvoiceForm
      nextInvoiceNumber={nextNumber}
      generatorTransferId={isInvoiceTransferId(searchParams.generatorTransfer) ? searchParams.generatorTransfer : undefined}
      defaultValues={defaultValues}
      plan={plan}
      assistantScope={createHash('sha256').update(userId).digest('hex')}
    />
  )
}
