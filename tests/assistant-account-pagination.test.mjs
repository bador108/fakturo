import test from 'node:test'
import assert from 'node:assert/strict'
import { after } from 'node:test'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { readAccount } = runtime.load('assistant/account-tools.js')
const action = (offset, extra = {}) => ({ kind: 'read_account', area: 'clients', offset, ...extra })

function database(rows, { error = null, countOverride } = {}) {
  const calls = []
  return { calls, deps: {
    getPlan: async () => 'free',
    getDb: async () => ({ from(table) {
      const filters = [], orders = []
      let start = 0, end = Infinity
      const query = {
        select(...args) { calls.push([table, 'select', ...args]); return query },
        eq(key, value) { calls.push([table, 'eq', key, value]); filters.push(row => row[key] === value); return query },
        ilike(key, pattern) { calls.push([table, 'ilike', key, pattern]); filters.push(row => row[key].toLowerCase().includes(pattern.slice(1, -1).toLowerCase())); return query },
        order(key, options) { calls.push([table, 'order', key, options]); orders.push([key, options.ascending]); return query },
        limit(limit) { calls.push([table, 'limit', limit]); end = limit; return query },
        range(from, to) { calls.push([table, 'range', from, to]); start = from; end = to + 1; return query },
        then(resolve, reject) {
          const matching = rows.filter(row => filters.every(filter => filter(row))).sort((left, right) => {
            for (const [key, ascending] of orders) {
              const comparison = left[key].localeCompare(right[key])
              if (comparison) return ascending ? comparison : -comparison
            }
            return 0
          })
          return Promise.resolve({ data: matching.slice(start, end), count: countOverride ?? matching.length, error }).then(resolve, reject)
        },
      }
      return query
    } }),
  } }
}

test('Client pages retain the owner filter, exact total and a stable tie-breaker without losing records', async () => {
  const rows = Array.from({ length: 61 }, (_, index) => ({ id: String(index).padStart(4, '0'), name: `Client ${String(Math.floor(index / 3)).padStart(2, '0')}`, user_id: 'owner' }))
  const fixture = database([...rows].reverse().concat({ id: 'victim', name: 'Client 00', user_id: 'other-user' }))
  const pages = []
  for (const offset of [undefined, 25, 50]) pages.push(await readAccount(action(offset), 'owner', fixture.deps))
  assert.deepEqual(pages.map(page => page.records.length), [25, 25, 11])
  assert.deepEqual(pages.map(page => page.offset), [0, 25, 50])
  assert.deepEqual(pages.map(page => page.next_offset), [25, 50, null])
  assert.deepEqual(pages.map(page => page.truncated), [true, true, false])
  assert(pages.every(page => page.count === 61 && page.limit === 25))
  assert.deepEqual(pages.flatMap(page => page.records.map(row => row.id)), rows.map(row => row.id))
  assert.equal(fixture.calls.filter(call => call[1] === 'eq' && call[2] === 'user_id' && call[3] === 'owner').length, 3)
  assert.equal(fixture.calls.filter(call => call[1] === 'order' && call[2] === 'id').length, 3)
  assert.deepEqual(fixture.calls.filter(call => call[1] === 'range').map(call => call.slice(2)), [[25, 49], [50, 74]])
})

test('Client pagination preserves name searches and reports empty or terminal pages honestly', async () => {
  const rows = [{ id: 'a', name: 'ABC', user_id: 'owner' }, { id: 'b', name: 'Other', user_id: 'owner' }, { id: 'c', name: 'ABC', user_id: 'other-user' }]
  const fixture = database(rows)
  const search = await readAccount(action(0, { query: '%_ABC\\' }), 'owner', fixture.deps)
  assert.deepEqual(search.records.map(row => row.id), ['a'])
  assert.equal(search.count, 1); assert.equal(search.next_offset, null); assert.equal(search.truncated, false)
  const beyond = await readAccount(action(25), 'owner', fixture.deps)
  assert.deepEqual(beyond.records, []); assert.equal(beyond.count, 2); assert.equal(beyond.next_offset, null); assert.equal(beyond.truncated, false)
})

test('Invalid client offsets fail before private reads; anonymous requests never access the database', async () => {
  const noRead = () => { throw new Error('Unexpected database or plan access') }
  const deps = { getDb: noRead, getPlan: noRead }
  for (const offset of [-1, 1.5, 10_001, '25', Number.NaN, Number.POSITIVE_INFINITY]) {
    await assert.rejects(readAccount(action(offset), 'owner', deps), { code: 'INVALID_TASK' })
  }
  await assert.rejects(readAccount(action(25, { id: 'saved-client' }), 'owner', deps), { code: 'INVALID_TASK' })
  await assert.rejects(readAccount(action(25, { area: 'invoices' }), 'owner', deps), { code: 'INVALID_TASK' })
  assert.equal(await readAccount(action(25), null, deps), null)
  const fixture = database([], { countOverride: 10_050 })
  const cap = await readAccount(action(10_000), 'owner', fixture.deps)
  assert.equal(cap.offset, 10_000); assert.equal(cap.next_offset, null); assert.equal(cap.truncated, true)
  const failed = database([], { error: { message: 'Database unavailable' } })
  await assert.rejects(readAccount(action(0), 'owner', failed.deps), { code: 'DATABASE_UNAVAILABLE' })
})
