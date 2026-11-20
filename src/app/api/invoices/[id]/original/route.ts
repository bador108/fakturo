import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { originalPdfResponse } from '@/lib/import/pdf-server'

// Původní PDF importované faktury. Jen pro vlastníka, soubor se čte na serveru a posílá přímo.
export async function GET(_req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }) {
  const params = await paramsPromise
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = createServiceClient()
  const { data } = await db.from('invoices').select('invoice_number, import_file_path, import_file_name')
    .eq('id', params.id).eq('user_id', userId).eq('import_source', 'pdf').maybeSingle()
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return originalPdfResponse(db, userId, data)
}
