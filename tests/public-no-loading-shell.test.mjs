import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// Regrese z 19. 10.–4. 11.: loading.tsx nad veřejnými stránkami poslal crawlerům v HTML jen „Načítám…“
// a skryl obsah (pokles indexace od 24. 10.). Loading shell smí být jen u přihlášené appky a checkoutu.
const ALLOWED = new Set([
  'src/app/[locale]/(dashboard)/loading.tsx',
  'src/app/[locale]/checkout/loading.tsx',
])

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (/^loading\.(t|j)sx?$/.test(entry.name)) out.push(full.split(path.sep).join('/'))
  }
  return out
}

test('public pages have no loading.tsx suspense shell', () => {
  const found = walk('src/app')
  const forbidden = found.filter((file) => !ALLOWED.has(file))
  assert.deepEqual(forbidden, [], `loading shell na veřejné cestě skryje obsah crawlerům: ${forbidden.join(', ')}`)
})
