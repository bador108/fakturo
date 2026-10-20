import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { readAccount } = runtime.load('assistant/account-tools.js')
const { parseModelAction, actionInstructions } = runtime.load('assistant/gemini.js')
const now = () => new Date('2026-10-20T12:00:00Z')
const action = (area, extra = {}) => ({ kind: 'read_account', answer: 'Read account totals', area, ...extra })
const expense = (extra = {}) => ({ user_id: 'owner', id: 'expense', amount: 100, currency: 'CZK', category: 'software', date: '2026-10-10', ...extra })
const invoice = (extra = {}) => ({ user_id: 'owner', id: 'invoice', status: 'paid', subtotal: 100, total: 121, currency: 'CZK', issue_date: '2026-10-10', invoice_type: 'faktura', ...extra })

function database(tables = {}, { plan = 'start', errors = {}, counts = {}, clock = now } = {}) {
  const calls = []
  return { calls, deps: {
    getPlan: async () => plan, now: clock,
    getDb: async () => ({ from(table) {
      const filters = [], orders = []
      let limit = Infinity
      const query = {
        select(fields, options) { calls.push([table, 'select', fields, options]); return query },
        eq(key, value) { calls.push([table, 'eq', key, value]); filters.push(row => row[key] === value); return query },
        in(key, values) { filters.push(row => values.includes(row[key])); return query },
        gte(key, value) { filters.push(row => row[key] >= value); return query },
        lt(key, value) { filters.push(row => row[key] < value); return query },
        order(key, options) { orders.push([key, options.ascending]); return query },
        limit(value) { calls.push([table, 'limit', value]); limit = value; return query },
        then(resolve, reject) {
          const matching = (tables[table] ?? []).filter(row => filters.every(filter => filter(row))).sort((a, b) => {
            for (const [key, ascending] of orders) {
              const result = String(a[key]).localeCompare(String(b[key]))
              if (result) return ascending ? result : -result
            }
            return 0
          })
          return Promise.resolve({ data: matching.slice(0, limit), count: Object.hasOwn(counts, table) ? counts[table] : matching.length, error: errors[table] ?? null }).then(resolve, reject)
        },
      }
      return query
    } }),
  } }
}

test('Financial aggregates require verified authentication and Start/Pro before querying account data', async () => {
  const noAccess = () => { throw new Error('Unexpected private database access') }
  for (const area of ['expense_summary', 'tax_inputs']) {
    assert.equal(await readAccount(action(area), null, { getDb: noAccess, getPlan: noAccess }), null)
    assert.deepEqual(await readAccount(action(area), 'owner', { getDb: noAccess, getPlan: async () => 'free' }), { error: 'START_REQUIRED', area })
    for (const plan of ['start', 'pro']) {
      const fixture = database({}, { plan })
      assert.equal((await readAccount(action(area), 'owner', fixture.deps)).truncated, false)
    }
  }
})

test('Expense totals use owned records, preserve currencies and categories, and exclude dates outside the actual period', async () => {
  const fixture = database({ expenses: [
    expense({ amount: 0.1 }), expense({ amount: 0.2 }), expense({ amount: '10.10', category: 'hardware' }),
    expense({ amount: 25, currency: 'EUR' }), expense({ amount: 3, category: null }),
    expense({ amount: 999, user_id: 'other-user' }),
    expense({ amount: 999, date: '2026-09-30' }), expense({ amount: 999, date: '2026-10-21' }),
  ] })
  const result = await readAccount(action('expense_summary', { user_id: 'other-user' }), 'owner', fixture.deps)
  assert.equal(result.count, 5); assert.equal(result.included, 5); assert.equal(result.truncated, false)
  assert.equal(result.totals.CZK.amount, 13.4); assert.equal(result.totals.EUR.amount, 25)
  assert.equal(result.totals.CZK.categories.software.amount, 0.3)
  assert.equal(result.totals.CZK.categories.hardware.amount, 10.1)
  assert.equal(result.totals.CZK.categories.unclassified.amount, 3)
  assert.equal(result.period, 'this_month'); assert.equal(result.start, '2026-10-01'); assert.equal(result.end, '2026-10-20')
  assert.equal(result.date_basis, 'expense_date')
  assert(fixture.calls.some(call => call[1] === 'eq' && call[2] === 'user_id' && call[3] === 'owner'))
  assert(!JSON.stringify(fixture.calls).includes('other-user'))
})

test('Tax inputs use paid/unpaid subtotals and negative credit notes, excluding other documents and keeping recorded expenses separate', async () => {
  const fixture = database({ invoices: [
    invoice({ subtotal: 100, total: 121 }), invoice({ subtotal: -20, total: -24.2, invoice_type: 'opravny' }),
    invoice({ subtotal: 30, status: 'sent' }), invoice({ subtotal: 40, status: 'overdue' }),
    invoice({ subtotal: 11, currency: 'EUR' }),
    ...['draft', 'cancelled'].map(status => invoice({ status, subtotal: 999 })),
    ...['zalohova', 'ddpp', 'nabidka'].map(invoice_type => invoice({ invoice_type, subtotal: 999 })),
    invoice({ user_id: 'other-user', subtotal: 999 }), invoice({ issue_date: '2025-12-31', subtotal: 999 }),
    invoice({ issue_date: '2026-10-21', subtotal: 999 }),
  ], expenses: [expense({ amount: 9 }), expense({ amount: 2, currency: 'EUR' }), expense({ user_id: 'other-user', amount: 999 })] })
  const result = await readAccount(action('tax_inputs'), 'owner', fixture.deps)
  assert.equal(result.period, 'this_year'); assert.equal(result.start, '2026-01-01')
  assert.deepEqual(result.totals.CZK, { income_paid: 80, income_unpaid: 70, paid_count: 2, unpaid_count: 2, expenses: 9, expense_count: 1 })
  assert.deepEqual(result.totals.EUR, { income_paid: 11, income_unpaid: 0, paid_count: 1, unpaid_count: 0, expenses: 2, expense_count: 1 })
  assert.equal(result.invoices.count, 5); assert.equal(result.expenses.count, 2); assert.equal(result.truncated, false)
  assert.equal(result.date_basis.invoices, 'issue_date'); assert.equal(result.date_basis.expenses, 'date')
  for (const field of ['profit', 'tax_due', 'vat_payer', 'vat_deduction']) assert.equal(result[field], undefined)
  assert.match(result.note, /not actual payment dates/)
})

test('Financial periods share one Prague clock and handle January, last month and all records without future dates', async () => {
  let clockCalls = 0
  const fixture = database({ expenses: [
    expense({ amount: 1, date: '2025-12-01' }), expense({ amount: 2, date: '2025-12-31' }),
    expense({ amount: 4, date: '2026-01-01' }), expense({ amount: 8, date: '2026-01-02' }),
  ] }, { clock: () => { clockCalls++; return new Date('2025-12-31T23:30:00Z') } })
  const month = await readAccount(action('expense_summary'), 'owner', fixture.deps)
  assert.equal(month.start, '2026-01-01'); assert.equal(month.end, '2026-01-01'); assert.equal(month.totals.CZK.amount, 4)
  const previous = await readAccount(action('expense_summary', { period: 'last_month' }), 'owner', fixture.deps)
  assert.equal(previous.start, '2025-12-01'); assert.equal(previous.end, '2025-12-31'); assert.equal(previous.totals.CZK.amount, 3)
  const all = await readAccount(action('expense_summary', { period: 'all' }), 'owner', fixture.deps)
  assert.equal(all.start, null); assert.equal(all.end, '2026-01-01'); assert.equal(all.totals.CZK.amount, 7)
  await readAccount(action('tax_inputs'), 'owner', fixture.deps)
  assert.equal(clockCalls, 4)
})

test('Financial aggregates report both bounded and unknown coverage instead of presenting partial amounts as complete', async () => {
  const fixture = database({ expenses: Array.from({ length: 1001 }, (_, i) => expense({ id: String(i).padStart(5, '0'), amount: 1 })) })
  const expenses = await readAccount(action('expense_summary'), 'owner', fixture.deps)
  assert.equal(expenses.count, 1001); assert.equal(expenses.included, 1000); assert.equal(expenses.totals.CZK.amount, 1000); assert.equal(expenses.truncated, true)
  const tax = await readAccount(action('tax_inputs'), 'owner', fixture.deps)
  assert.equal(tax.expenses.truncated, true); assert.equal(tax.invoices.truncated, false); assert.equal(tax.truncated, true)
  const unknown = database({ expenses: [expense()] }, { counts: { expenses: null } })
  assert.equal((await readAccount(action('expense_summary'), 'owner', unknown.deps)).truncated, true)
  assert.equal((await readAccount(action('tax_inputs'), 'owner', unknown.deps)).expenses.truncated, true)
  const exact = database({ expenses: Array.from({ length: 1000 }, () => expense({ amount: 1 })) })
  assert.equal((await readAccount(action('expense_summary'), 'owner', exact.deps)).truncated, false)
  assert(fixture.calls.filter(call => call[1] === 'limit').every(call => call[2] === 1000))
})

test('Financial reads fail closed on either source failure, invalid money or unsupported aggregate filters', async () => {
  for (const source of ['expenses', 'invoices']) {
    const fixture = database({}, { errors: { [source]: { message: 'Unavailable' } } })
    await assert.rejects(readAccount(action('tax_inputs'), 'owner', fixture.deps), { code: 'DATABASE_UNAVAILABLE' })
  }
  for (const value of [null, undefined, '', 'not-a-number', Number.NaN, Infinity, 1e308]) {
    const fixture = database({ expenses: [expense({ amount: value })] })
    await assert.rejects(readAccount(action('expense_summary'), 'owner', fixture.deps), { code: 'DATABASE_UNAVAILABLE' })
  }
  const missingSubtotal = database({ invoices: [invoice({ subtotal: null })] })
  await assert.rejects(readAccount(action('tax_inputs'), 'owner', missingSubtotal.deps), { code: 'DATABASE_UNAVAILABLE' })
  for (const extra of [{ id: 'owned-id' }, { query: 'Alza' }, { status: 'paid' }, { offset: 25 }, { period: 'last_year' }]) {
    const fixture = database()
    await assert.rejects(readAccount(action('expense_summary', extra), 'owner', fixture.deps), { code: 'INVALID_TASK' })
    assert.equal(fixture.calls.length, 0)
  }
})

test('Both model providers share the new read areas and explicit expense, tax and cash-flow limits', () => {
  for (const area of ['expense_summary', 'tax_inputs']) assert.equal(parseModelAction(action(area)).area, area)
  for (const area of ['expense_summary', 'tax_inputs']) for (const filter of [{ period: 'last_year' }, { status: 'paid' }, { status: 'unknown' }, { query: 'Alza' }]) {
    assert.throws(() => parseModelAction(action(area, filter)), { code: 'PROVIDER_ERROR' })
  }
  const instructions = actionInstructions('cs')
  assert.match(instructions, /area=expense_summary/); assert.match(instructions, /area=tax_inputs/)
  assert.match(instructions, /not a personal tax calculation/); assert.match(instructions, /never ask an authenticated user to register again/)
})
