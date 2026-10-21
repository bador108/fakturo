import fs from 'node:fs'
import readline from 'node:readline'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const failure = () => new Error('DATABASE_RESTORE_VERIFICATION_FAILED')
const identifier = '(?:"(?:[^"\\n]|"")+"|[A-Za-z_][A-Za-z0-9_$]*)'
const copyHeader = new RegExp(`^COPY (${identifier})\\.(${identifier}) \\(.*\\) FROM stdin;$`)
const unquote = value => value.startsWith('"') ? value.slice(1, -1).replaceAll('""', '"') : value
const quote = value => `"${value.replaceAll('"', '""')}"`

/** Reads COPY framing only; row bytes are counted and never parsed, printed or returned. */
export async function countDumpRows(dataFile, tocFile) {
  const entries = fs.readFileSync(tocFile, 'utf8').split(/\r?\n/).filter(line => /^\d+; \d+ \d+ TABLE DATA public /.test(line)).length
  const tables = [], names = new Set()
  let current = null
  const lines = readline.createInterface({ input: fs.createReadStream(dataFile), crlfDelay: Infinity })
  for await (const line of lines) {
    if (current) {
      if (line === '\\.') { tables.push(current); current = null }
      else current.rows++
      continue
    }
    if (!line.startsWith('COPY ')) continue
    const match = line.match(copyHeader)
    if (!match || unquote(match[1]) !== 'public') throw failure()
    const name = unquote(match[2])
    if (names.has(name)) throw failure()
    names.add(name)
    current = { name, rows: 0n }
  }
  if (current || !entries || tables.length !== entries) throw failure()
  return tables
}

async function countIsolatedTables(sql) {
  // Target is deliberately fixed to the throwaway CI service. No production URL
  // or environment-provided hostname/database can redirect the verification.
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.RESTORE_PSQL_BIN || '/usr/lib/postgresql/17/bin/psql', [
      '-X', '--no-psqlrc', '--host=127.0.0.1', '--port=5432', '--username=postgres', '--dbname=fakturo_restore_ci',
      '--no-align', '--tuples-only', '--field-separator=|', '--set=ON_ERROR_STOP=1', '--quiet',
    ], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true })
    let output = '', overflow = false
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', text => { output += text; if (output.length > 1024 * 1024) { overflow = true; child.kill() } })
    // pg errors can quote data values; never forward stderr or exception details.
    child.stderr.resume()
    child.on('error', () => reject(failure()))
    child.on('close', code => code === 0 && !overflow ? resolve(output) : reject(failure()))
    child.stdin.on('error', () => {})
    child.stdin.end(sql)
  })
}

export async function verifyDbRestore(dataFile, tocFile, query = countIsolatedTables) {
  const tables = await countDumpRows(dataFile, tocFile)
  if (!['users', 'invoices', 'invoice_items'].every(name => tables.some(table => table.name === name))) throw failure()
  // ONLY prevents inherited or partition descendants from being counted twice.
  const sql = tables.map((table, i) => `SELECT ${i}, count(*) FROM ONLY "public".${quote(table.name)};`).join('\n')
  const output = await query(sql)
  const results = output.trim().split(/\r?\n/)
  if (results.length !== tables.length) throw failure()
  for (let i = 0; i < results.length; i++) {
    const match = results[i].match(/^(\d+)\|(\d+)$/)
    if (!match || Number(match[1]) !== i || BigInt(match[2]) !== tables[i].rows) throw failure()
  }
  return { verified: true, tables: tables.length }
}

async function main() {
  const [dataFile, tocFile] = process.argv.slice(2)
  if (!dataFile || !tocFile) throw failure()
  console.log(JSON.stringify(await verifyDbRestore(dataFile, tocFile)))
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => { console.error('Database restore verification failed; no data was printed.'); process.exitCode = 1 })
}
