import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { verifyDbRestore, countDumpRows } from '../scripts/verify-db-restore.mjs'

async function fixture(run, { data, toc } = {}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'fakturo-db-restore-'))
  const dataFile = path.join(directory, 'data.sql'), tocFile = path.join(directory, 'toc.txt')
  await fs.writeFile(dataFile, data ?? '-- private fixture\nCOPY public.users (id, name) FROM stdin;\nuser_1\tPrivate Customer\nuser_2\tEscaped\\nNewline\n\\.\nCOPY public.invoices (id, notes) FROM stdin;\n\\\\.\t\\N\n\\.\nCOPY public.invoice_items (id) FROM stdin;\n\\.\n')
  await fs.writeFile(tocFile, toc ?? '1; 0 123 TABLE DATA public users postgres\n2; 0 124 TABLE DATA public invoices postgres\n3; 0 125 TABLE DATA public invoice_items postgres\n')
  try { return await run(dataFile, tocFile) }
  finally {
    const resolved = path.resolve(directory)
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()))
    assert(path.basename(resolved).startsWith('fakturo-db-restore-'))
    await fs.rm(resolved, { recursive: true, force: true })
  }
}

test('Restore verification counts every COPY block, empty tables, escaped newline and terminator data without reading fields', async () => {
  await fixture(async (data, toc) => {
    const tables = await countDumpRows(data, toc)
    assert.deepEqual(tables.map(table => table.rows), [2n, 1n, 0n])
    const result = await verifyDbRestore(data, toc, async sql => {
      assert.match(sql, /FROM ONLY "public"\."users"/)
      assert(!sql.includes('Private Customer'))
      return '0|2\n1|1\n2|0\n'
    })
    assert.deepEqual(result, { verified: true, tables: 3 })
  })
})

test('Any missing, extra or mismatched restored row/table fails instead of accepting a partial restore', async () => {
  await fixture(async (data, toc) => {
    for (const output of ['0|1\n1|1\n2|0', '0|2\n1|1', '0|2\n1|1\n2|0\n3|1', '0|2\n0|1\n2|0', 'private provider failure']) {
      await assert.rejects(verifyDbRestore(data, toc, async () => output), /^Error: DATABASE_RESTORE_VERIFICATION_FAILED$/)
    }
  })
})

test('Restore verification rejects absent COPY blocks, truncated streams and duplicate or outside-public tables', async () => {
  for (const data of ['', 'COPY public.users (id) FROM stdin;\nprivate\n', 'COPY auth.users (id) FROM stdin;\n\\.\n', 'COPY public.users (id) FROM stdin;\n\\.\nCOPY public.users (id) FROM stdin;\n\\.\n']) {
    await fixture(async (file, toc) => { await assert.rejects(countDumpRows(file, toc), /^Error: DATABASE_RESTORE_VERIFICATION_FAILED$/) }, { data })
  }
})

test('Quoted table identifiers remain identifiers and cannot inject SQL', async () => {
  await fixture(async (data, toc) => {
    await verifyDbRestore(data, toc, async sql => {
      assert.equal(sql.split('\n')[3], 'SELECT 3, count(*) FROM ONLY "public"."odd""; table";')
      return '0|0\n1|0\n2|0\n3|1'
    })
  }, { data: 'COPY public.users (id) FROM stdin;\n\\.\nCOPY public.invoices (id) FROM stdin;\n\\.\nCOPY public.invoice_items (id) FROM stdin;\n\\.\nCOPY "public"."odd""; table" (id) FROM stdin;\nprivate\n\\.\n', toc: '1; 0 123 TABLE DATA public users postgres\n2; 0 124 TABLE DATA public invoices postgres\n3; 0 125 TABLE DATA public invoice_items postgres\n4; 0 126 TABLE DATA public odd"; table postgres\n' })
})

test('A structurally incomplete dump cannot pass merely because its remaining tables restore', async () => {
  await fixture(async (data, toc) => {
    let queried = false
    await assert.rejects(verifyDbRestore(data, toc, async () => { queried = true; return '0|0' }), /^Error: DATABASE_RESTORE_VERIFICATION_FAILED$/)
    assert.equal(queried, false)
  }, { data: 'COPY public.users (id) FROM stdin;\n\\.\n', toc: '1; 0 123 TABLE DATA public users postgres\n' })
})
