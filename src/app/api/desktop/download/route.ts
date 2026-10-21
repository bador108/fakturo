import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { windowsRelease, WINDOWS_INSTALLER, WINDOWS_INSTALLER_PATH } from '@/lib/desktop-release'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const { userId } = await auth()
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  const release = windowsRelease()
  if (release.url) return NextResponse.redirect(release.url, { status: 307, headers })
  try {
    const file = await stat(WINDOWS_INSTALLER_PATH)
    return new Response(Readable.toWeb(createReadStream(WINDOWS_INSTALLER_PATH)) as ReadableStream, {
      headers: { ...headers, 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${WINDOWS_INSTALLER}"`, 'Content-Length': String(file.size), 'X-Content-Type-Options': 'nosniff' },
    })
  } catch {
    return NextResponse.json({ error: 'Windows installer is not available' }, { status: 503, headers })
  }
}
