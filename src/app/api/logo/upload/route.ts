import { auth } from '@clerk/nextjs/server'
import { logRuntimeError } from '@/lib/runtime-log'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { getEffectivePlan } from '@/lib/stripe'
import { isPaid } from '@/lib/plan'
import { apiT } from '@/lib/apiLocale'
import { LOGO_EXTENSIONS, LOGO_MAX_BYTES, detectLogoImageType } from '@/lib/logoSources'

// Logo do faktury: jen PNG, JPEG a WebP podle skutečného obsahu souboru (ne podle MIME z prohlížeče),
// max. 2 MB. SVG už nepřijímáme: může obsahovat skript a bucket s logy je veřejný.
export async function POST(req: Request) {
  const t = await apiT(req)
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { data: user } = await db.from('users').select('plan, email').eq('id', userId).single()
  if (!isPaid(getEffectivePlan(user?.plan ?? 'free', user?.email))) {
    return NextResponse.json({ error: t('logoPro'), code: 'START_REQUIRED' }, { status: 403 })
  }

  // Odmítnout zjevně velký požadavek dřív, než se celý načte do paměti.
  const declaredLength = Number(req.headers.get('content-length') ?? 0)
  if (declaredLength > LOGO_MAX_BYTES + 64 * 1024) {
    return NextResponse.json({ error: t('logoTooLarge') }, { status: 413 })
  }

  const formData = await req.formData().catch(() => null)
  const file = formData?.get('file')
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: t('missingFile') }, { status: 400 })
  if (file.size > LOGO_MAX_BYTES) {
    return NextResponse.json({ error: t('logoTooLarge') }, { status: 413 })
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes.byteLength > LOGO_MAX_BYTES) {
    return NextResponse.json({ error: t('logoTooLarge') }, { status: 413 })
  }
  const type = detectLogoImageType(bytes)
  if (!type) {
    return NextResponse.json({ error: t('logoFormats') }, { status: 400 })
  }

  // Cesta začíná user_id, ať jde storage policy jednoduše omezit na "vlastní složku".
  const path = `${userId}/${Date.now()}.${LOGO_EXTENSIONS[type]}`

  const { error: uploadErr } = await db.storage.from('logos').upload(path, bytes, {
    contentType: type,
    upsert: false,
  })
  if (uploadErr) {
    logRuntimeError({ source: 'handled', area: 'app', code: 'UPLOAD_FAILED', method: 'POST' })
    return NextResponse.json({ error: t('logoUploadFailed') }, { status: 500 })
  }

  const { data: publicUrl } = db.storage.from('logos').getPublicUrl(path)
  return NextResponse.json({ url: publicUrl.publicUrl })
}
