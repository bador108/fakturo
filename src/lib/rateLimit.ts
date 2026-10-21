import { createServiceClient } from '@/lib/supabase'
import { createHash } from 'node:crypto'

// Jednoduchý DB-backed rate limit pro veřejné no-auth endpointy (Vercel serverless
// nemá sdílenou paměť mezi instancemi, takže in-memory počítadlo by nefungovalo
// spolehlivě). Používá se jen tam, kde přiznaný request/min objem je nízký.
export async function checkRateLimit(
  table: string,
  ip: string,
  max: number,
  windowMinutes: number
): Promise<boolean> {
  try {
    const { data, error } = await createServiceClient().rpc('consume_public_rate_limit', {
      p_bucket: table,
      p_key_hash: createHash('sha256').update(`${table}:${ip}`).digest('hex'),
      p_max: max,
      p_window_seconds: Math.ceil(windowMinutes * 60),
    })
    return !error && data === true
  } catch {
    return false
  }
}

export function getClientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
}
