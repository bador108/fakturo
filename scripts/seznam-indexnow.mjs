import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { notifySeznam } from './lib/seznam-indexnow.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const help = 'Použití: npm run seo:seznam -- --url https://fakturo.online/ [--url další-URL] [--urls-file seznam.txt] [--submit]\nBez --submit se provede jen náhled; Seznam se nekontaktuje.'

async function main() {
  const args = process.argv.slice(2)
  if (args.length === 1 && args[0] === '--help') { console.log(help); return }
  let submit = false
  const urls = []
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--submit' && !submit) { submit = true; continue }
    if (!['--url', '--urls-file'].includes(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw new Error(help)
    const option = args[i]
    const value = args[++i]
    if (option === '--url') urls.push(value)
    else {
      const stat = await fs.stat(value)
      if (!stat.isFile() || stat.size > 1_000_000) throw new Error('Seznam URL musí být soubor do 1 MB.')
      const text = await fs.readFile(value, 'utf8')
      urls.push(...text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean))
    }
  }
  if (!urls.length) throw new Error(help)
  const directory = path.join(root, 'public')
  const names = (await fs.readdir(directory)).filter(name => /^[a-f0-9]{32}\.txt$/.test(name))
  if (names.length !== 1) throw new Error('V public musí být právě jeden IndexNow klíč.')
  const key = names[0].slice(0, -4)
  if (await fs.readFile(path.join(directory, names[0]), 'utf8') !== key) throw new Error('IndexNow soubor musí obsahovat pouze shodný klíč bez BOM či konce řádku.')
  console.log(JSON.stringify(await notifySeznam({ urls, key, submit }), null, 2))
}

main().catch(error => { console.error(error.message); process.exitCode = 1 })
