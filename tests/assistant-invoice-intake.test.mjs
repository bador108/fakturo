import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { assistantRuntime } from '../scripts/faktik-runtime.mjs'

const runtime = assistantRuntime()
after(() => runtime.cleanup())
const { invoiceIntake } = runtime.load('assistant/intake.js')
const { answerAssistant, parseAssistantRequest } = runtime.load('assistant/service.js')
const { conversationHistory } = runtime.load('assistant/conversation.js')
const { taskTitle } = runtime.load('assistant/tasks.js')
const unexpected = () => { throw new Error('A bare invoice request must not call a provider, quota, authentication or account tools') }
const free = {
  config: { provider: 'nvidia', model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', apiKey: 'test-only', fetcher: unexpected },
  consumeQuota: unexpected, getSession: unexpected, lookupCompany: unexpected, privateContext: unexpected, readAccount: unexpected, prepareTask: unexpected, signInMessage: 'Sign in',
}
const input = (locale, question, history = []) => parseAssistantRequest({ locale, messages: [...history, { role: 'user', content: question }] })
const languages = [
  ['cs', 'Vytvoř mi fakturu', 'Čau vystavíš mi fakturu?', 'Ahoj, mohl bys mi prosím vytvořit fakturu?', 'Potřeboval bych vystavit fakturu.'],
  ['en', 'Create me an invoice', 'Hi, could you create an invoice for me, please?', 'Hey, can you help me prepare an invoice?', "I'd like an invoice, please."],
  ['de', 'Erstelle mir eine Rechnung', 'Hallo, kannst du mir bitte eine Rechnung erstellen?', 'Guten Tag, könntest du mir eine Rechnung ausstellen?', 'Ich möchte eine Rechnung.'],
  ['fr', 'Crée-moi une facture', "Bonjour, pourrais-tu me créer une facture, s'il te plaît ?", 'Salut, tu peux me faire une facture ?', "J'ai besoin d'une facture."],
  ['es', 'Crea una factura', 'Hola, ¿podrías crearme una factura, por favor?', '¿Me puedes hacer una factura?', 'Me gustaría una factura.'],
  ['it', 'Crea una fattura', 'Ciao, potresti crearmi una fattura, per favore?', 'Puoi farmi una fattura?', 'Vorrei una fattura.'],
  ['pl', 'Wystaw mi fakturę', 'Cześć, czy mógłbyś wystawić mi fakturę?', 'Dzień dobry, możesz przygotować mi fakturę, proszę?', 'Chciałbym fakturę.'],
  ['nl', 'Maak een factuur', 'Hoi, zou je een factuur voor mij kunnen maken?', 'Goedemorgen, kun je een factuur opstellen alsjeblieft?', 'Ik wil graag een factuur.'],
  ['pt', 'Cria uma fatura', 'Olá, podes criar-me uma fatura, por favor?', 'Bom dia, poderia preparar uma fatura para mim?', 'Gostaria de uma fatura.'],
  ['sk', 'Vytvor mi faktúru', 'Ahoj, mohol by si mi prosím vystaviť faktúru?', 'Čau, môžeš mi pripraviť faktúru?', 'Potreboval by som faktúru.'],
]

test('Natural invoice creation requests start localized intake without any external call in ten languages', async () => {
  for (const [locale, ...phrases] of languages) {
    const canonical = await answerAssistant(input(locale, phrases[0]), free)
    for (const phrase of phrases) {
      const reply = await answerAssistant(input(locale, phrase), free)
      assert.equal(reply.answer, canonical.answer, `${locale}: ${phrase}`)
      assert.equal(reply.source, 'knowledge'); assert.deepEqual(reply.citations, [])
      assert.equal(reply.draft, undefined); assert.equal(reply.confirmation, undefined); assert.equal(reply.actions, undefined)
    }
  }
})

test('Previously supported command and registration phrases remain supported', async () => {
  const originals = [
    'vytvor mi fakturu', 'vytvor fakturu', 'vystav mi fakturu', 'vystav fakturu', 'udelej mi fakturu', 'udelej fakturu', 'chci vytvorit fakturu', 'priprav mi fakturu', 'potrebuju fakturu', 'potrebuji fakturu', 'jsem zaregistrovany chci abys mi vytvoril fakturu', 'jsem prihlaseny chci abys mi vytvoril fakturu',
    'create an invoice', 'create me an invoice', 'make me an invoice', 'prepare an invoice', 'erstelle eine rechnung', 'erstelle mir eine rechnung', 'cree une facture', 'cree moi une facture', 'crea una factura', 'hazme una factura', 'crea una fattura', 'utworz fakture', 'wystaw mi fakture', 'maak een factuur', 'maak een factuur voor mij', 'cria uma fatura',
  ]
  for (const phrase of originals) assert.equal((await answerAssistant(input('cs', phrase), free)).source, 'knowledge', phrase)
  for (const phrase of ['Prosím o vystavení faktury.', 'Dobrý den, vytvoříš mi prosím jednu fakturu?', 'Udělal bys mi fakturu?', 'Ahoj 👋 vystavíš mi fakturu prosím?']) assert.equal((await answerAssistant(input('cs', phrase), free)).source, 'knowledge', phrase)
})

test('Earlier greetings, product FAQs and login statements do not suppress a new empty intake', async () => {
  for (const [locale, canonical, polite] of languages) {
    const history = [
      { role: 'user', content: 'Čau' }, { role: 'assistant', content: 'Ahoj!' },
      { role: 'user', content: 'Co je Fakturo?' }, { role: 'assistant', content: 'Fakturo pomáhá s fakturací.' },
      { role: 'user', content: 'Jsem přihlášený' }, { role: 'assistant', content: 'Jak ti pomůžu?' },
    ]
    for (const phrase of [canonical, polite]) assert.equal((await answerAssistant(input(locale, phrase, history), free)).source, 'knowledge', `${locale}: ${phrase}`)
  }
})

test('Questions, negations, other document actions and compound commands are not mistaken for empty invoice creation', () => {
  const excluded = [
    'Jak vystavím fakturu?', 'Můžeš mi říct, jak vytvořit fakturu?', 'Nechci vytvořit fakturu.', 'Nevystavuj mi fakturu.', 'Vytvoř mi fakturu a smaž klienta.', 'Vytvoř mi fakturu a pošli ji e-mailem.', 'Vystav mi fakturu a nastav upomínky.',
    'How do I create an invoice?', 'Do not create an invoice.', 'Create an invoice and send it.', 'Send my invoice.', 'Delete an invoice.', 'Copy an invoice.',
    'Wie erstelle ich eine Rechnung?', 'Bitte erstelle keine Rechnung.', 'Sende meine Rechnung.',
    'Comment créer une facture ?', 'Ne crée pas de facture.', 'Envoie ma facture.',
    '¿Cómo puedo crear una factura?', 'No quiero crear una factura.', 'Envía mi factura.',
    'Come creare una fattura?', 'Non creare una fattura.', 'Invia la fattura.',
    'Jak wystawić fakturę?', 'Nie twórz faktury.', 'Wyślij fakturę.',
    'Hoe maak ik een factuur?', 'Maak geen factuur.', 'Verstuur mijn factuur.',
    'Como criar uma fatura?', 'Não cria uma fatura.', 'Envia a fatura.',
    'Ako vytvorím faktúru?', 'Nechcem vytvoriť faktúru.', 'Pošli faktúru.',
  ]
  for (const question of excluded) assert.equal(invoiceIntake(question, 'cs', [{ role: 'user', content: question }]), null, question)
})

test('Recipient, item, price and tax information always leave the bare intake path', () => {
  const concrete = [
    ['cs', 'Čau vystavíš mi fakturu pro ABC s.r.o.?'], ['cs', 'Vytvoř mi fakturu na 5000 Kč.'], ['cs', 'Vystav fakturu za konzultace.'], ['cs', 'Vytvoř fakturu, nejsem plátce DPH.'],
    ['en', 'Please create an invoice for ABC.'], ['en', 'Create an invoice for 5000 EUR.'], ['de', 'Erstelle eine Rechnung für ABC.'], ['fr', 'Crée une facture pour ABC.'],
    ['es', 'Crea una factura para ABC.'], ['it', 'Crea una fattura per ABC.'], ['pl', 'Wystaw fakturę dla ABC.'], ['nl', 'Maak een factuur voor ABC.'], ['pt', 'Cria uma fatura para ABC.'], ['sk', 'Vytvor faktúru pre ABC.'],
  ]
  for (const [locale, question] of concrete) assert.equal(invoiceIntake(question, locale, [{ role: 'user', content: question }]), null, question)
})

test('An ongoing invoice retains previously collected details and its serialized draft instead of restarting', async () => {
  const draft = { client_name: 'ABC s.r.o.', currency: 'CZK', vat_payer: null, items: [{ description: 'Konzultace', quantity: 1, unit: 'h', unit_price: 5000, vat_rate: null }] }
  for (const [locale, canonical, polite] of languages) {
    const initial = invoiceIntake(canonical, locale, [{ role: 'user', content: canonical }])
    for (const detail of ['ABC s.r.o.', '5000 CZK', 'Konzultace', 'I am not a VAT payer', 'I am not VAT registered', 'Nie jestem podatnikiem VAT']) {
      const history = [{ role: 'user', content: canonical }, { role: 'assistant', content: initial.answer }, { role: 'user', content: detail }, { role: 'assistant', content: 'Doplníš ještě zbytek údajů?' }]
      assert.equal(invoiceIntake(polite, locale, [...history, { role: 'user', content: polite }]), null, `${locale}: ${detail}`)
    }
    const history = conversationHistory([{ role: 'user', content: 'ABC s.r.o. – konzultace za 5000 CZK' }, { role: 'assistant', content: 'Zkontroluj návrh.', draft }])
    assert.equal(invoiceIntake(polite, locale, [...history, { role: 'user', content: polite }]), null, locale)
    const pendingSave = conversationHistory([{ role: 'assistant', content: 'Review.', confirmation: { token: 'private-token', title: taskTitle(locale, 'create_invoice_draft'), lines: ['ABC s.r.o.', '5000 CZK'] } }])
    assert.equal(invoiceIntake(polite, locale, [...pendingSave, { role: 'user', content: polite }]), null, `${locale}: pending save`)
    let calls = 0
    const reply = await answerAssistant(input(locale, polite, history), {
      ...free, consumeQuota: async () => true, getSession: async () => ({ authenticated: true }),
      config: { ...free.config, fetcher: async (_url, options) => {
        calls++
        const context = JSON.parse(JSON.parse(options.body).messages[1].content)
        assert(context.messages.some(message => message.content.includes('ABC s.r.o.') && message.content.includes('5000')))
        return Response.json({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ kind: 'answer', answer: 'Doplň prosím údaje k tomuto návrhu.' }) } }] })
      } },
    })
    assert.equal(calls, 1); assert.equal(reply.source, 'nvidia')
  }
  const earlierDetails = [{ role: 'user', content: 'Pro ABC za konzultaci 5000 CZK.' }, { role: 'user', content: 'Vytvoř mi fakturu' }]
  assert.equal(invoiceIntake('Vytvoř mi fakturu', 'cs', earlierDetails), null)
})

test('An explicit new invoice or a completed prior draft can start a fresh intake', async () => {
  const draft = { client_name: 'Earlier client', currency: 'CZK', vat_payer: false, items: [{ description: 'Earlier item', quantity: 1, unit: 'ks', unit_price: 10, vat_rate: 0 }] }
  const unconfirmed = conversationHistory([{ role: 'assistant', content: 'Review.', draft }])
  assert.equal((await answerAssistant(input('cs', 'Ahoj, vytvoř mi novou fakturu prosím.', unconfirmed), free)).source, 'knowledge')
  const completed = conversationHistory([{ role: 'assistant', content: 'Saved.', draft, completed: true }])
  assert.equal((await answerAssistant(input('en', 'Could you create an invoice for me?', completed), free)).source, 'knowledge')
})
