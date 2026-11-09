import { NextResponse } from 'next/server'

// Stahování FAKTURO Desktop z webu je ukončené (rozhodnutí majitele, 2026-11).
// Adresa vrací 410 Gone, aby staré záložky nedostaly instalátor ani matoucí 404.
// Už nainstalované aplikace dál fungují přes /desktop/* a /api/desktop/{status,connect}.
export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json(
    { error: 'FAKTURO Desktop is no longer offered for download.' },
    { status: 410, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } },
  )
}
