import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { windowsRelease } from '@/lib/desktop-release'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { userId } = await auth()
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  const { available, version } = windowsRelease()
  return NextResponse.json({ available, version }, { headers })
}
