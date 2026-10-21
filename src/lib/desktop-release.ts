import 'server-only'
import { existsSync } from 'node:fs'
import path from 'node:path'
import desktop from '../../desktop/package.json'

export const WINDOWS_INSTALLER = `FAKTURO-Desktop-Setup-${desktop.version}.exe`
export const WINDOWS_INSTALLER_PATH = path.join(process.cwd(), 'desktop', 'release', WINDOWS_INSTALLER)

export function windowsRelease() {
  const value = process.env.FAKTURO_WINDOWS_DOWNLOAD_URL
  let url: string | null = null
  if (value) {
    try {
      const parsed = new URL(value)
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) url = parsed.href
    } catch { /* A malformed deployment setting must not create a broken link. */ }
  }
  return { available: !!url || existsSync(WINDOWS_INSTALLER_PATH), url, version: desktop.version }
}
