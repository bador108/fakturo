// Pomocník pro úpravy: node scripts/i18n/edit.mjs <spec.mjs>, kde spec exportuje pole [soubor, [[z, na], …]].
// Zachová CRLF konce řádků a spadne, když některý text nenajde (ať se nic neupraví potichu napůl).
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const spec = (await import(pathToFileURL(resolve(process.argv[2])).href)).default
for (const [file, pairs] of spec) {
  let s = readFileSync(file, 'utf8')
  const crlf = s.includes('\r\n')
  s = s.replace(/\r\n/g, '\n')
  for (const [from, to] of pairs) {
    if (!s.includes(from)) throw new Error(`${file}: nenalezeno:\n${from.slice(0, 160)}`)
    s = s.split(from).join(to)
  }
  writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s)
  console.log('✓', file)
}
