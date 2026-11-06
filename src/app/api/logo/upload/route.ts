import { auth } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid } from '@/lib/plan'
import { apiT } from '@/lib/apiLocale'

const MAX_SIZE = 2 * 1024 * 1024 // 2 MB — logo do faktury, není důvod řešit víc
const EXT_BY_TYPE: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/webp': 'webp',
}

export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { data: user } = await db.from('users').select('plan, email').eq('id', userId).single()
  if (!isPaid(getEffectivePlan(user?.plan ?? 'free', user?.email))) {
    return NextResponse.json({ error: t('logoPro'), code: 'START_REQUIRED' }, { status: 403 })
  }

  const formData = await req.formData()
  const file = formData.get('file')
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: t('missingFile') }, { status: 400 })
  const ext = EXT_BY_TYPE[file.type]
  if (!ext) {
    return NextResponse.json({ error: t('logoFormats') }, { status: 400 })
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: t('logoTooLarge') }, { status: 400 })
  }

  // Cesta začíná user_id, ať jde storage policy jednoduše omezit na "vlastní složku".
  const path = `${userId}/${Date.now()}.${ext}`

  const { error: uploadErr } = await db.storage.from('logos').upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (uploadErr) {
    logRuntimeError({ source: 'handled', area: 'app', code: 'UPLOAD_FAILED', method: 'POST' })
    return NextResponse.json({ error: t('logoUploadFailed') }, { status: 500 })
  }

  const { data: publicUrl } = db.storage.from('logos').getPublicUrl(path)
  return NextResponse.json({ url: publicUrl.publicUrl })
}
