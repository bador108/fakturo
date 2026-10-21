import { auth } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getUserPlan, isPaid } from '@/lib/plan'
import { apiT } from '@/lib/apiLocale'

const MAX_SIZE = 8 * 1024 * 1024
const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'application/pdf': 'pdf',
}

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!isPaid(await getUserPlan(userId))) {
    return NextResponse.json({ error: t('expensesPaid'), code: 'START_REQUIRED' }, { status: 403 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: t('missingFile') }, { status: 400 })

  const ext = EXT_BY_TYPE[file.type]
  if (!ext) return NextResponse.json({ error: t('receiptFormats') }, { status: 400 })
  if (file.size > MAX_SIZE) return NextResponse.json({ error: t('receiptTooLarge') }, { status: 400 })

  // Příponu bereme z ověřeného typu, ne z názvu souboru od uživatele.
  const path = `${userId}/${crypto.randomUUID()}.${ext}`
  const db = createServiceClient()
  const { error } = await db.storage.from('receipts').upload(path, file, { contentType: file.type, upsert: false })
  if (error) {
    logRuntimeError({ source: 'handled', area: 'documents', code: 'UPLOAD_FAILED', method: 'POST' })
    return NextResponse.json({ error: t('receiptUploadFailed') }, { status: 500 })
  }

  return NextResponse.json({ path })
}
