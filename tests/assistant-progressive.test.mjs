import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { answerAssistant, parseAssistantRequest } = runtime.load('assistant/service.js')
const { parseModelAction, actionInstructions } = runtime.load('assistant/gemini.js')
const { progressQuestion } = runtime.load('assistant/progress-copy.js')
const { invoiceIntake, expenseIntake } = runtime.load('assistant/intake.js')
const { invoiceTaxQuestion } = runtime.load('assistant/progressive.js')
const locales = ['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk']
const unexpected = () => { throw Error('Unexpected provider, quota, account lookup or mutation') }
const base = { config: null, consumeQuota: unexpected, privateContext: unexpected, lookupCompany: unexpected, readAccount: unexpected, prepareTask: unexpected, signInMessage: 'Sign in' }
const input = (locale, question, history = []) => parseAssistantRequest({ locale, messages: [...history, { role: 'user', content: question }] })
const response = value => Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }] })
const config = fetcher => ({ provider: 'nvidia', apiKey: 'test-only', model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', fetcher })

test('Bare invoices ask only for the recipient and bare expenses ask only for the vendor, locally in ten languages', async () => {
  const invoices = ['Čau vystavíš mi fakturu?', 'Could you create an invoice for me?', 'Erstelle mir bitte eine Rechnung', 'Crée-moi une facture', 'Crea una factura', 'Crea una fattura', 'Wystaw mi fakturę', 'Maak een factuur', 'Cria uma fatura', 'Vytvor mi faktúru']
  const expenses = ['Ahoj, můžeš mi přidat výdaj?', 'Hi, could you add an expense for me?', 'Hallo, kannst du eine Ausgabe hinzufügen?', 'Bonjour, peux-tu ajouter une dépense ?', 'Hola, puedes añadir un gasto por favor?', 'Ciao, puoi aggiungere una spesa?', 'Cześć, możesz dodać wydatek?', 'Hoi, kun je een uitgave toevoegen?', 'Olá, podes adicionar uma despesa?', 'Ahoj, môžeš mi pridať výdavok?']
  for (const [index, locale] of locales.entries()) {
    for (const [question, field] of [[invoices[index], 'invoice_recipient'], [expenses[index], 'expense_vendor']]) {
      const reply = await answerAssistant(input(locale, question), base)
      assert.equal(reply.answer, progressQuestion(locale, field), `${locale}: ${question}`)
      assert.equal(reply.source, 'knowledge'); assert.equal(reply.confirmation, undefined); assert.equal(reply.draft, undefined)
    }
    const prompt = actionInstructions(locale)
    assert(prompt.includes('Ask ONE specific question per reply'))
    assert(prompt.includes('Never assume today'))
    assert(!prompt.includes('Komu fakturuješ, za co a za jakou částku a měnu?'))
  }
})

test('A supplied expense vendor, amount or purpose is retained instead of restarting the expense intake', () => {
  const start = 'Přidej mi výdaj'
  const first = expenseIntake(start, 'cs', [{ role: 'user', content: start }])
  for (const detail of ['Adobe', '500 CZK', 'Licence grafického programu']) {
    const messages = [{ role: 'user', content: start }, { role: 'assistant', content: first.answer }, { role: 'user', content: detail }, { role: 'assistant', content: 'Doplníš ještě údaj?' }, { role: 'user', content: start }]
    assert.equal(expenseIntake(start, 'cs', messages), null)
  }
  for (const question of ['Jak přidám výdaj?', 'Smaž výdaj', 'Zkopíruj výdaj', 'Nepřidávej výdaj', 'Přidej výdaj Adobe za 500 Kč', 'Add an expense and delete an invoice']) assert.equal(expenseIntake(question, 'cs', [{ role: 'user', content: question }]), null, question)
})

test('Incomplete model creation output becomes the next localized question without a mutation or invented fields', () => {
  const completeItem = { description: 'Consulting', quantity: 1, unit_price: 5000, vat_rate: null }
  for (const locale of locales) {
    const invoiceSteps = [
      [{}, 'invoice_recipient'],
      [{ client_name: ' ' }, 'invoice_recipient'],
      [{ client_name: 'ABC' }, 'invoice_description'],
      [{ client_name: 'ABC', items: null }, 'invoice_description'],
      [{ client_name: 'ABC', items: ' ' }, 'invoice_description'],
      [{ client_name: 'ABC', items: [{ description: 'Consulting' }] }, 'invoice_quantity'],
      [{ client_name: 'ABC', items: [{ description: 'Consulting', quantity: 1 }] }, 'invoice_amount'],
      [{ client_name: 'ABC', items: [completeItem] }, 'invoice_currency'],
    ]
    for (const [draft, field] of invoiceSteps) {
      const action = parseModelAction({ kind: 'prepare_invoice', answer: 'Draft.', draft }, locale)
      assert.deepEqual(action, { kind: 'answer', answer: progressQuestion(locale, field) })
    }
    const expenseSteps = [
      [{}, 'expense_vendor'], [{ vendor: ' ' }, 'expense_vendor'], [{ vendor: 'Adobe' }, 'expense_amount'], [{ vendor: 'Adobe', amount: 500 }, 'expense_currency'], [{ vendor: 'Adobe', amount: 500, currency: 'CZK' }, 'expense_date'],
    ]
    for (const [payload, field] of expenseSteps) {
      const action = parseModelAction({ kind: 'propose_action', answer: 'Ready.', task: { operation: 'create_expense', payload } }, locale)
      assert.deepEqual(action, { kind: 'answer', answer: progressQuestion(locale, field) })
    }
  }
  for (const task of [
    { operation: 'create_expense', payload: { vendor: 'Adobe', user_id: 'someone-else' } },
    { operation: 'create_expense', payload: { vendor: 'Adobe', amount: -10 } },
    { operation: 'create_expense', payload: { vendor: 'Adobe', date: '2026-02-31' } },
  ]) assert.throws(() => parseModelAction({ kind: 'propose_action', answer: 'Ready.', task }), { code: 'PROVIDER_ERROR' })
})

test('Follow-up questions see the earlier recipient and line item even beyond the old ten-message limit', async () => {
  const history = [
    { role: 'user', content: 'Vytvoř mi fakturu' }, { role: 'assistant', content: progressQuestion('cs', 'invoice_recipient') },
    { role: 'user', content: 'ABC s.r.o.' }, { role: 'assistant', content: progressQuestion('cs', 'invoice_description') },
    { role: 'user', content: 'Konzultace' }, { role: 'assistant', content: progressQuestion('cs', 'invoice_quantity') },
    { role: 'user', content: 'Jedna hodina' }, { role: 'assistant', content: progressQuestion('cs', 'invoice_amount') },
    { role: 'user', content: '5000' }, { role: 'assistant', content: progressQuestion('cs', 'invoice_currency') },
  ]
  let calls = 0
  const reply = await answerAssistant(input('cs', 'Ještě upřesním měnu.', history), {
    ...base, getSession: async () => ({ authenticated: true }), consumeQuota: async () => true,
    config: config(async (_url, options) => {
      calls++
      const sent = JSON.parse(JSON.parse(options.body).messages[1].content).messages
      assert.equal(sent.length, 11)
      assert(sent.some(message => message.content === 'ABC s.r.o.'))
      assert(sent.some(message => message.content === 'Konzultace'))
      return response({ kind: 'prepare_invoice', answer: 'Draft.', draft: { client_name: 'ABC s.r.o.', items: [{ description: 'Konzultace', quantity: 1, unit_price: 5000 }] } })
    }),
  })
  assert.equal(calls, 1); assert.equal(reply.answer, progressQuestion('cs', 'invoice_currency')); assert.equal(reply.confirmation, undefined)
})

test('Expense date and currency are asked separately instead of accepting defaults supplied by the model', async () => {
  for (const locale of locales) {
    const task = { operation: 'create_expense', payload: { vendor: 'Adobe', description: 'Licence', amount: 500, currency: 'CZK', date: '2026-10-19' } }
    let proposals = 0
    const deps = { ...base, config: config(async () => response({ kind: 'propose_action', answer: 'Ready.', task })), consumeQuota: async () => true, getSession: async () => ({ authenticated: true }), prepareTask: async () => { proposals++; return { token: 'signed', title: 'Review', lines: ['Adobe', '500 CZK'] } } }
    const history = [{ role: 'user', content: 'Přidej výdaj Adobe za licenci 500.' }]
    const currency = await answerAssistant(input(locale, 'Doplňuji výdaj.', history), deps)
    assert.equal(currency.answer, progressQuestion(locale, 'expense_currency')); assert.equal(proposals, 0)
    history.push({ role: 'assistant', content: currency.answer }, { role: 'user', content: 'CZK' })
    const dated = await answerAssistant(input(locale, 'Pokračuj s výdajem.', history), deps)
    assert.equal(dated.answer, progressQuestion(locale, 'expense_date')); assert.equal(proposals, 0)
    history.push({ role: 'assistant', content: dated.answer }, { role: 'user', content: '2026-10-19' })
    const ready = await answerAssistant(input(locale, 'Připrav jej ke kontrole.', history), deps)
    assert(ready.confirmation); assert.equal(proposals, 1)
  }
})

test('An unclear expense purpose is clarified once and an explicitly skipped description remains optional', async () => {
  const task = { operation: 'create_expense', payload: { vendor: 'Shop', amount: 500, currency: 'EUR', date: '2026-10-19' } }
  let proposals = 0
  const deps = { ...base, config: config(async () => response({ kind: 'propose_action', answer: 'Ready.', task })), consumeQuota: async () => true, getSession: async () => ({ authenticated: true }), prepareTask: async () => { proposals++; return { token: 'signed', title: 'Review', lines: ['Shop'] } } }
  const history = [{ role: 'user', content: 'Add expense Shop 500 EUR today.' }]
  const purpose = await answerAssistant(input('en', 'Prepare the expense.', history), deps)
  assert.equal(purpose.answer, progressQuestion('en', 'expense_description')); assert.equal(proposals, 0)
  history.push({ role: 'assistant', content: purpose.answer }, { role: 'user', content: 'Without description.' })
  const ready = await answerAssistant(input('en', 'Prepare it for review.', history), deps)
  assert(ready.confirmation); assert.equal(proposals, 1)
})

test('VAT status, rate and price basis are separate questions that preserve the invoice until confirmation', async () => {
  for (const locale of locales) {
    const draft = { client_name: 'ABC', currency: 'CZK', vat_payer: true, items: [{ description: 'Consulting', quantity: 1, unit_price: 5000, vat_rate: null }] }
    let proposals = 0
    const deps = { ...base, config: config(async () => response({ kind: 'prepare_invoice', answer: 'Draft.', draft })), consumeQuota: async () => true, getSession: async () => ({ authenticated: true }), prepareTask: async () => { proposals++; return { token: 'signed', title: 'Review', lines: ['ABC', '5000 CZK'] } } }
    const history = [{ role: 'user', content: 'Create an invoice for ABC for Consulting, 5000 CZK.' }]
    const status = await answerAssistant(input(locale, 'Continue preparing.', history), deps)
    assert.equal(status.answer, progressQuestion(locale, 'invoice_tax_status')); assert.equal(proposals, 0)
    assert.equal(status.draft.client_name, 'ABC')
    history.push({ role: 'assistant', content: status.answer }, { role: 'user', content: 'Yes' })
    const rates = await answerAssistant(input(locale, 'Continue preparing.', history), deps)
    assert.equal(rates.answer, progressQuestion(locale, 'invoice_tax_rates')); assert.equal(proposals, 0)
    history.push({ role: 'assistant', content: rates.answer }, { role: 'user', content: '21 %' })
    draft.items[0].vat_rate = 21
    const basis = await answerAssistant(input(locale, 'Continue preparing.', history), deps)
    assert.equal(basis.answer, progressQuestion(locale, 'invoice_price_basis')); assert.equal(proposals, 0)
    history.push({ role: 'assistant', content: basis.answer }, { role: 'user', content: 'Excluding VAT.' })
    const ready = await answerAssistant(input(locale, 'Prepare it for review.', history), deps)
    assert(ready.confirmation); assert.equal(proposals, 1)
    assert.equal(ready.draft.client_name, 'ABC'); assert.equal(ready.draft.items[0].description, 'Consulting')
  }
})

test('A short VAT answer follows a natural model question without asking the same status again', () => {
  const variants = [
    ['cs', 'Jsi plátcem DPH?', 'Ne'], ['en', 'Is your business registered for VAT?', 'No'], ['de', 'Bist du in Deutschland umsatzsteuerpflichtig?', 'Nein'], ['fr', 'Es-tu redevable de la TVA ?', 'Non'], ['es', '¿Eres sujeto de IVA?', 'No'], ['it', 'Hai una partita IVA?', 'No'], ['pl', 'Czy jesteś podatnikiem VAT?', 'Nie'], ['nl', 'Ben je geregistreerd voor btw?', 'Nee'], ['pt', 'És sujeito passivo de IVA?', 'Não'], ['sk', 'Si platiteľom DPH?', 'Nie som'],
  ]
  const draft = { client_name: 'ABC', currency: 'CZK', vat_payer: false, items: [{ description: 'Consulting', quantity: 1, unit_price: 5000, vat_rate: 0 }] }
  for (const [locale, question, answer] of variants) assert.equal(invoiceTaxQuestion(draft, [{ role: 'assistant', content: question }, { role: 'user', content: answer }], locale), null, `${locale}: ${question}`)
})
