import { NextResponse } from 'next/server'

// Capability probe only; ticket minting still requires an authenticated POST.
export function GET() {
  return NextResponse.json({ protocolVersion: 1 }, { headers: { 'Cache-Control': 'no-store' } })
}
