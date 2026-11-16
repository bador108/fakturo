import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { answerAssistant, parseAssistantRequest } = runtime.load('assistant/service.js')
const { directKnowledgeAnswer, knowledgeChunks, productKnowledge, normalize } = runtime.load('assistant/knowledge.js')
const { featureHelpEntries } = runtime.load('assistant/feature-help.js')
const { assistantSuggestions } = runtime.load('assistant/suggestions.js')
const { financialRequest } = runtime.load('assistant/financial-help.js')
const { summarizeExpenses, summarizeTaxInputs, financialWindow } = runtime.load('assistant/account-summary.js')
const { TaskError } = runtime.load('assistant/task-server.js')
const locales = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
const unexpected = () => { throw new Error('Unexpected model call, account access or write') }
const deps = { config: null, consumeQuota: unexpected, lookupCompany: unexpected, privateContext: unexpected, readAccount: unexpected, prepareTask: unexpected, signInMessage: 'Přihlas se.' }
const input = (locale, content) => parseAssistantRequest({ locale, messages: [{ role: 'user', content }] })
const window = financialWindow('this_month', new Date('2026-10-20T12:00:00Z'))
const result = data => ({ data, count: data.length, error: null })
const expenses = () => summarizeExpenses(result([{ amount: 1210, currency: 'CZK', category: 'software' }]), window)

test('Curated feature guidance is available without a provider, quota or account in every supported language', async () => {
  for (const locale of locales) {
    const entries = featureHelpEntries(locale)
    assert(entries.length >= 18, locale)
    assert(new Set(entries.map(entry => entry.id)).size === entries.length, locale)
    assert(entries.find(entry => entry.id === 'capabilities'), locale)
    for (const entry of entries) {
      assert(entry.title && entry.answer && entry.questions.length, `${locale}:${entry.id}`)
      assert.match(entry.route, /^\/(?!\/)/)
      assert(!entry.route.includes('://'))
      const reply = await answerAssistant(input(locale, entry.questions[0]), deps)
      assert.equal(reply.answer, entry.answer, `${locale}:${entry.id}`)
      assert.equal(reply.source, 'knowledge')
      const target = `https://fakturo.online${locale === 'cs' ? '' : `/${locale}`}${entry.route === '/' ? '' : entry.route}`
      assert.equal(reply.actions[0].url, target, `${locale}:${entry.id}`)
      assert.equal(reply.confirmation, undefined)
      assert.equal(reply.draft, undefined)
      assert(knowledgeChunks(locale).some(chunk => chunk.text === entry.answer), `${locale}:${entry.id}`)
    }
    assert.equal(productKnowledge(locale).capabilities, entries.find(entry => entry.id === 'capabilities').answer)
  }
})

test('Private financial questions reach one authenticated read without a language model or a write', async () => {
  for (const locale of locales) {
    for (const page of ['expenses', 'dane']) {
      const prompt = assistantSuggestions(locale, true, page)[page === 'expenses' ? 1 : 0]
      const request = financialRequest(prompt)
      assert(request, `${locale}:${prompt}`)
      let reads = 0, quotas = 0, sessions = 0
      const reply = await answerAssistant(input(locale, prompt), {
        ...deps,
        getSession: async () => { sessions++; return { authenticated: true } },
        consumeQuota: async () => { quotas++; return true },
        readAccount: async action => {
          reads++
          assert.deepEqual(action, { kind: 'read_account', answer: '', ...request })
          if (request.area === 'expense_summary') return expenses()
          return summarizeTaxInputs(result([{ status: 'paid', subtotal: 10000, currency: 'CZK', invoice_type: 'faktura' }]), result([]), window)
        },
      })
      assert.equal(sessions, 1); assert.equal(quotas, 1); assert.equal(reads, 1)
      assert.equal(reply.source, 'knowledge')
      assert(reply.answer.length > 50)
      assert.equal(reply.confirmation, undefined); assert.equal(reply.draft, undefined)
      assert(reply.actions[0].url.endsWith(page === 'dane' ? '/dane' : '/expenses'))
    }
  }
})

test('Financial reads reject anonymous sessions, exhausted quota and database failures honestly', async () => {
  const prompt = 'Kolik mám výdajů tento měsíc?'
  const anonymous = await answerAssistant(input('cs', prompt), { ...deps, getSession: async () => ({ authenticated: false }) })
  assert.equal(anonymous.answer, deps.signInMessage)
  await assert.rejects(answerAssistant(input('cs', prompt), { ...deps, getSession: async () => ({ authenticated: true }), consumeQuota: async () => false }), { code: 'RATE_LIMIT' })
  const unavailable = await answerAssistant(input('cs', prompt), {
    ...deps, getSession: async () => ({ authenticated: true }), consumeQuota: async () => true,
    readAccount: async () => { throw new TaskError('DATABASE_UNAVAILABLE', 503) },
  })
  assert(!/0\s*Kč|nemáš.*výdaj|žádné výdaje/i.test(unavailable.answer))
  assert.equal(unavailable.confirmation, undefined)
  const free = await answerAssistant(input('cs', prompt), {
    ...deps, getSession: async () => ({ authenticated: true }), consumeQuota: async () => true,
    readAccount: async () => ({ area: 'expense_summary', error: 'START_REQUIRED' }),
  })
  assert.match(free.answer, /Start/)
  assert(free.actions.some(action => action.url.endsWith('/cenik')))
})

test('Task instructions and personalized questions are not replaced by static product answers', () => {
  for (const prompt of [
    'Přidej výdaj za software 1210 Kč ze včerejška.',
    'Uprav výdaj od Adobe na 500 Kč.',
    'Smaž výdaj od Adobe.',
    'Kolik mám výdajů tento měsíc?',
    'Připrav mi podklady k daním',
    'Nastav upomínku sedm dní po splatnosti.',
    'Vytvoř šablonu Konzultace za 1000 CZK na hodinu.',
    'Pozastav pravidelnou fakturu pro ABC.',
  ]) assert.equal(directKnowledgeAnswer(prompt, 'cs'), null, prompt)
})

test('Every FAQ alias resolves to its own guide and the guest entry opens the public generator', () => {
  for (const locale of locales) {
    const seen = new Map()
    for (const entry of featureHelpEntries(locale)) for (const alias of entry.questions) {
      const key = normalize(alias)
      assert(!seen.has(key), `${locale}: conflicting alias ${alias} (${seen.get(key)}, ${entry.id})`)
      seen.set(key, entry.id)
      const reply = directKnowledgeAnswer(alias, locale)
      assert.equal(reply.answer, entry.answer, `${locale}:${alias}`)
      assert(reply.actions[0].url.endsWith(entry.route))
    }
  }
  const guest = directKnowledgeAnswer('Můžu začít bez registrace?', 'cs')
  assert(guest.actions.some(action => action.url === 'https://fakturo.online/faktura-online-zdarma'))
})

test('Page suggestions expose useful supported requests and keep public guidance', () => {
  for (const locale of locales) {
    const receipt = assistantSuggestions(locale, true, 'expenses')[2]
    const taxes = assistantSuggestions(locale, true, 'dane')[1]
    assert(directKnowledgeAnswer(receipt, locale), `${locale}:${receipt}`)
    assert(directKnowledgeAnswer(taxes, locale), `${locale}:${taxes}`)
    assert.equal(assistantSuggestions(locale, false).length, 3)
    assert.equal(assistantSuggestions(locale, true, 'invoices').length, 3)
  }
})
