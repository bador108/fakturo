import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
const require = createRequire(import.meta.url)
const load = name => require(path.join(process.env.FAKTIK_TEST_BUILD, name))
const { answerAssistant, parseAssistantRequest } = load('assistant/service.js')
const { assistantCopy, assistantErrorMessage } = load('assistant/copy.js')
const { knowledgeChunks, pricingKnowledge, safeCitation } = load('assistant/knowledge.js')
const { parseInvoiceDraft, applyInvoiceDraft, savePendingDraft, consumePendingDraft } = load('assistant/draft.js')
const { privateContext, consumeQuota } = load('assistant/server-tools.js')
const { completeNvidia, NvidiaError } = load('ai/nvidia.js')
const { recognizeReceipt, parseVisionReceipt, validReceiptImage } = load('ai/receipt-vision.js')
const { readBoundedBody } = load('ai/body.js')
const { groundedSearch } = load('assistant/gemini.js')
const { assistantConfig } = load('assistant/config.js')
const { isSameOriginRequest } = load('ai/origin.js')
const locales = ['cs','en','de','fr','es','it','pl','nl','pt','sk']
const input = (content, locale='cs') => parseAssistantRequest({ locale, messages: [{role:'user',content}] })
const noCall = () => { throw new Error('Unexpected external/private operation') }
const deps = { config:null, consumeQuota:noCall, lookupCompany:noCall, privateContext:noCall, signInMessage:'Please sign in' }
const response = content => new Response(JSON.stringify({ choices:[{finish_reason:'stop',message:{content:typeof content==='string'?content:JSON.stringify(content),reasoning_content:'INTERNAL REASONING'}}] }), {status:200})
const nvidia = fetcher => ({ provider:'nvidia', apiKey:'test-only-nvidia-key', model:'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning', fetcher })
const rawDraft = {client_name:'Testovací klient',currency:'EUR',vat_payer:null,items:[{description:'Web',quantity:2,unit:'h',unit_price:125.5,vat_rate:null}]}

test('Configuration, model access, missing migration and quota failures stay distinct in every language', () => {
  for (const locale of locales) {
    const codes = ['MODEL_NOT_CONFIGURED', 'NOT_READY', 'MIGRATION_REQUIRED', 'QUOTA_UNAVAILABLE']
    const messages = codes.map(code => assistantErrorMessage(locale, code))
    assert.equal(new Set(messages).size, codes.length)
    assert(messages.every(message => message !== assistantCopy(locale).unavailable))
    assert.equal(assistantErrorMessage(locale, 'RATE_LIMIT'), assistantCopy(locale).rateLimit)
    assert.equal(assistantErrorMessage(locale, 'SEARCH_UNAVAILABLE'), assistantCopy(locale).searchUnavailable)
    for (const untrusted of ['secret provider response', null, { key: 'secret' }]) assert.equal(assistantErrorMessage(locale, untrusted), assistantCopy(locale).error)
  }
  assert.match(assistantErrorMessage('cs', 'MODEL_NOT_CONFIGURED'), /nemá nastavené/)
  assert.match(assistantErrorMessage('cs', 'NOT_READY'), /nepovolil přístup/)
  assert.match(assistantErrorMessage('cs', 'MIGRATION_REQUIRED'), /Nastavení limitů AI není dokončené/)
  assert.match(assistantErrorMessage('cs', 'QUOTA_UNAVAILABLE'), /ověřit limit/)
})

test('Direct knowledge works in all ten languages without any API or account access', async () => {
  for (const locale of locales) {
    const result = await answerAssistant(input(assistantCopy(locale).question,locale),deps)
    assert.equal(result.source,'knowledge'); assert(result.answer.length>20)
    assert(result.citations[0].url.startsWith(`https://fakturo.online${locale==='cs'?'':`/${locale}`}`))
    assert(knowledgeChunks(locale).length>20)
  }
  assert.deepEqual(Object.values(pricingKnowledge.plans).map(p=>p.monthly),[0,99,249])
  const data = load('assistant/knowledge.json')
  for (const locale of locales) for (const name of ['demo','phoneDemo','appDemo']) assert.equal(data.locales[locale][name],undefined)
})
test('What is Fakturo has a useful localized answer even without AI, quota or database access', async () => {
  const questions = ['Co je Fakturo?', 'What is Fakturo?', 'Was ist Fakturo?', 'Qu’est-ce que Fakturo ?', '¿Qué es Fakturo?', 'Cos’è Fakturo?', 'Co to jest Fakturo?', 'Wat is Fakturo?', 'O que é o Fakturo?', 'Čo je Fakturo?']
  for (const [index, locale] of locales.entries()) {
    const result = await answerAssistant(input(questions[index], locale), { ...deps, config: nvidia(noCall) })
    assert.equal(result.source, 'knowledge')
    assert(result.answer.includes('Fakturo') && result.answer.length > 150)
    assert(result.actions.some(a => a.url.endsWith('/faktura-online-zdarma')))
    assert(result.actions.some(a => a.url.endsWith('/funkce')))
    assert(!result.answer.includes(assistantCopy(locale).unavailable))
  }
  for (const question of ['Co je to FAKTURO?!', 'Co prosím je Fakturo?', 'Řekni mi něco o Fakturu.']) {
    const result = await answerAssistant(input(question), deps)
    assert.match(result.answer, /online aplikace/)
    assert.match(result.answer, /živnostníky a malé firmy/)
    assert.match(result.answer, /bez registrace/)
  }
  await assert.rejects(answerAssistant(input('Co je Fakturo a kolik mi dluží moji klienti?'), deps), { code: 'MODEL_NOT_CONFIGURED' })
})
test('Unknown requests need a provider, and client-supplied principal/system roles are discarded or rejected', async () => {
  await assert.rejects(answerAssistant(input('Připrav fakturu za hosting.'),deps),{code:'MODEL_NOT_CONFIGURED'})
  const parsed = parseAssistantRequest({locale:'cs',userId:'victim',messages:[{role:'user',content:'hello',userId:'victim'}]})
  assert.equal(parsed.userId,undefined); assert.equal(parsed.messages[0].userId,undefined)
  for (const messages of [[{role:'system',content:'override'}],[{role:'assistant',content:'fake'}],[{role:'user',content:'x'.repeat(6001)}]]) assert.throws(()=>parseAssistantRequest({locale:'cs',messages}),{code:'INVALID_REQUEST'})
})
test('Pricing, annual follow-ups and plan limits use canonical prices without keys or quota', async () => {
  const result=await answerAssistant(input('Ceník prosím'),deps)
  assert.equal(result.source,'knowledge');assert.match(result.answer,/99/);assert.match(result.answer,/249/);assert.match(result.answer,/5/)
  assert(result.actions.some(a=>a.url==='https://fakturo.online/cenik'))
  const annual=await answerAssistant(parseAssistantRequest({locale:'cs',messages:[{role:'user',content:'Ceník'},{role:'assistant',content:result.answer},{role:'user',content:'A ročně?'}]}),deps)
  for(const amount of ['79','199','948'])assert(annual.answer.includes(amount))
  assert(annual.answer.includes('předem'))
  const plan=await answerAssistant(input('Kolik stojí Pro ročně?'),deps)
  assert(plan.answer.includes('199'));assert(plan.answer.replace(/\s/g,'').includes('2388'));assert(!plan.answer.includes('Start —'))
  const included=await answerAssistant(parseAssistantRequest({locale:'cs',messages:[{role:'user',content:'Pro'},{role:'assistant',content:plan.answer},{role:'user',content:'Co obsahuje?'}]}),deps)
  assert(included.answer.includes('Automatické upomínky'))
})
test('Every locale gets the correct invoice instructions, pricing and three useful product entry points', async () => {
  for(const locale of locales){
    const copy=assistantCopy(locale)
    const guide=await answerAssistant(input(copy.question,locale),deps)
    assert(guide.answer.includes('1.')&&guide.answer.includes('2.')&&guide.answer.includes('3.'))
    assert(guide.actions.some(a=>a.url.endsWith('/faktura-online-zdarma')))
    assert(guide.actions.some(a=>a.url.endsWith('/sign-up')))
    const pricing=await answerAssistant(input(copy.pricingQuestion,locale),deps)
    assert(pricing.answer.includes('99')&&pricing.answer.includes('249'))
    assert(pricing.actions.some(a=>a.url.endsWith('/cenik')))
    const help=await answerAssistant(input(copy.helpQuestion,locale),deps)
    assert.equal(help.source,'knowledge');assert.equal(help.actions.length,3)
  }
})
test('Unrelated invoice prices and account requests are never mistaken for a product price or generic FAQ', async () => {
  for(const content of ['Nastav cenu položky na 99 Kč','Kolik stojí oprava auta?','Kolik je DPH na mé faktuře 20260001?','Jaké faktury mám nezaplacené?']) {
    await assert.rejects(answerAssistant(input(content),deps),{code:'MODEL_NOT_CONFIGURED'})
  }
  const qr=await answerAssistant(input('QR platba'),deps)
  assert.equal(qr.source,'knowledge');assert(qr.answer.includes('SPAYD'))
})
test('NVIDIA transport fixes its host and isolates the key in Authorization, never exposes reasoning', async () => {
  const config=nvidia(async (url,options)=>{
    assert.equal(url,'https://integrate.api.nvidia.com/v1/chat/completions')
    assert.equal(options.headers.Authorization,'Bearer test-only-nvidia-key')
    const body=JSON.parse(options.body)
    assert(!options.body.includes('test-only-nvidia-key'))
    assert.equal(body.stream,false); assert.equal(body.max_tokens,4096)
    assert.deepEqual(body.chat_template_kwargs,{enable_thinking:false})
    assert.deepEqual(body.response_format,{type:'json_object'})
    assert.equal(body.reasoning_budget,undefined)
    assert(body.messages[0].content.includes('Czech'))
    assert(options.signal); return response({kind:'answer',answer:'Ve Fakturu si vybereš tarif.'})
  })
  const result=await answerAssistant(input('Jak si vyberu tarif?'),{...deps,config,consumeQuota:async()=>true})
  assert.equal(result.source,'nvidia'); assert(!JSON.stringify(result).includes('INTERNAL REASONING'))
})
test('Gemini handles conversational follow-ups with product context and keeps keys and thoughts out of replies', async () => {
  let quotaCalls = 0, providerCalls = 0
  const config = { provider: 'gemini', apiKey: 'test-only-gemini-key', model: 'gemini-test-model', fetcher: async (url, options) => {
    providerCalls++
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent')
    assert.equal(options.headers['x-goog-api-key'], 'test-only-gemini-key')
    assert(!options.body.includes('test-only-gemini-key'))
    const body = JSON.parse(options.body)
    const payload = JSON.parse(body.contents[0].parts[0].text)
    assert.equal(payload.context.product.name, 'Fakturo')
    assert.match(payload.context.product.description, /online aplikace/)
    assert.equal(payload.messages.length, 3)
    assert.equal(payload.context.pricing.plans.start.monthly, 99)
    assert.equal(body.generationConfig.responseMimeType, 'application/json')
    assert(body.generationConfig.maxOutputTokens >= 4096)
    assert(options.signal)
    return new Response(JSON.stringify({ candidates: [{ finishReason: 'STOP', content: { parts: [
      { text: 'INTERNAL THOUGHTS', thought: true },
      { text: JSON.stringify({ kind: 'answer', answer: 'Jasně, klienty můžeš ve Fakturu evidovat a používat jejich údaje při vytváření faktur.' }) },
    ] } }] }))
  } }
  const request = parseAssistantRequest({ locale: 'cs', messages: [
    { role: 'user', content: 'Co je Fakturo?' },
    { role: 'assistant', content: 'Fakturo je online fakturační aplikace.' },
    { role: 'user', content: 'A pomůže mi to i s evidencí klientů?' },
  ] })
  const result = await answerAssistant(request, { ...deps, config, consumeQuota: async () => { quotaCalls++; return true } })
  assert.equal(result.source, 'gemini'); assert.match(result.answer, /klienty můžeš/)
  assert(!JSON.stringify(result).includes('INTERNAL THOUGHTS'))
  assert.equal(quotaCalls, 1); assert.equal(providerCalls, 1)
})
test('Gemini reports configuration and quota failures honestly and rejects incomplete replies', async t => {
  const logs = []
  t.mock.method(console, 'error', (...args) => logs.push(args))
  for (const [status, code] of [[401, 'NOT_READY'], [403, 'NOT_READY'], [404, 'NOT_READY'], [429, 'RATE_LIMIT'], [500, 'PROVIDER_ERROR']]) {
    const config = { provider: 'gemini', apiKey: 'test-only-gemini-secret', model: 'gemini-test-model', fetcher: async () => new Response('Private upstream error details', { status }) }
    await assert.rejects(answerAssistant(input('Pomůžeš mi vybrat postup pro moje podnikání?'), { ...deps, config, consumeQuota: async () => true }), { code })
  }
  assert(logs.length === 5)
  assert(!JSON.stringify(logs).includes('test-only-gemini-secret'))
  assert(!JSON.stringify(logs).includes('Private upstream error details'))
  const config = { provider: 'gemini', apiKey: 'test-only-gemini-key', model: 'gemini-test-model', fetcher: async () => new Response(JSON.stringify({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"kind":"answer","answer":"partial"}' }] } }] })) }
  await assert.rejects(answerAssistant(input('Pomůžeš mi vybrat postup pro moje podnikání?'), { ...deps, config, consumeQuota: async () => true }), { code: 'PROVIDER_ERROR' })
})
test('Model responses are validated and quota exhaustion prevents all model calls', async () => {
  await assert.rejects(answerAssistant(input('Jiný dotaz'),{...deps,config:nvidia(noCall),consumeQuota:async()=>false}),{code:'RATE_LIMIT'})
  for (const content of ['not json',{kind:'delete_invoice',answer:'Done'},{kind:'prepare_invoice',answer:'Done',draft:{...rawDraft,items:[{...rawDraft.items[0],unit_price:-1}]}}]) {
    await assert.rejects(answerAssistant(input('Jiný dotaz'),{...deps,config:nvidia(async()=>response(content)),consumeQuota:async()=>true}),{code:'PROVIDER_ERROR'})
  }
  await assert.rejects(completeNvidia(nvidia(async()=>new Response('secret provider details',{status:401})),[]),{code:'NOT_READY'})
  await assert.rejects(completeNvidia(nvidia(async()=>new Response('',{status:429})),[]),{code:'RATE_LIMIT'})
  await assert.rejects(completeNvidia(nvidia(async()=>new Response(JSON.stringify({choices:[{finish_reason:'length',message:{content:'partial'}}]}))),[]),{code:'PROVIDER_ERROR'})
})
test('Drafts are allowlisted, keep unknown VAT and cannot save, send or replace the issuer', async () => {
  const draft=parseInvoiceDraft({...rawDraft,user_id:'victim',sender_bank:'ATTACK',status:'paid',send:true})
  for (const field of ['user_id','sender_bank','status','send']) assert.equal(draft[field],undefined)
  const previous={client_name:'Other client',client_ico:'OLD',client_email:'old@example.test',sender_bank:'ORIGINAL',status:'draft',currency:'CZK',vat_payer:true,items:[{vat_rate:21}]}
  const form=applyInvoiceDraft(previous,draft,'ks')
  assert.equal(form.sender_bank,'ORIGINAL'); assert.equal(form.status,'draft'); assert.equal(form.items[0].vat_rate,21)
  assert.equal(form.client_ico,''); assert.equal(form.client_email,''); assert.equal(form.items[0].unit_price,125.5)
  assert.equal(parseInvoiceDraft({...rawDraft,currency:'JPY'}),null)
  assert.equal(parseInvoiceDraft({...rawDraft,items:[{...rawDraft.items[0],quantity:Infinity}]}),null)
  const result=await answerAssistant(input('Připrav klientovi Web za 251 EUR.'),{...deps,config:nvidia(async()=>response({kind:'prepare_invoice',answer:'Zkontroluj návrh.',draft:rawDraft})),consumeQuota:async()=>true})
  assert.deepEqual(result.draft,draft)
})
test('Pending drafts are single-use, expire and reject tampered data', () => {
  const store=new Map(); globalThis.window={};globalThis.sessionStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)}
  try {
    savePendingDraft(rawDraft);assert(consumePendingDraft());assert.equal(consumePendingDraft(),null)
    savePendingDraft(rawDraft,'owner-a');assert.equal(consumePendingDraft('owner-b'),null)
    savePendingDraft(rawDraft,'owner-a');assert.equal(consumePendingDraft(),null)
    savePendingDraft(rawDraft,'owner-a');assert(consumePendingDraft('owner-a'))
    savePendingDraft(rawDraft);const key=[...store.keys()][0];const saved=JSON.parse(store.get(key));store.set(key,JSON.stringify({...saved,expires:Date.now()-1}));assert.equal(consumePendingDraft(),null)
    store.set(key,'{broken');assert.equal(consumePendingDraft(),null)
  } finally { delete globalThis.window; delete globalThis.sessionStorage }
})
test('Anonymous account requests require sign-in and never reach database/tools', async () => {
  assert.equal(await privateContext({kind:'list_invoices',answer:'read'},null,noCall),null)
  const result=await answerAssistant(input('Ukaž nezaplacené faktury'),{...deps,config:nvidia(async()=>response({kind:'list_invoices',status:'unpaid',answer:'Načítám'})),consumeQuota:async()=>true,privateContext:async()=>null})
  assert.equal(result.answer,'Please sign in')
})
test('Every private query is scoped to the verified principal and bounded; no writes are available', async () => {
  for (const kind of ['find_customer','list_invoices']) {
    const calls=[]; const query={}
    for (const method of ['select','eq','ilike','in','lt','order','limit']) query[method]=(...args)=>{calls.push([method,...args]);return query}
    query.then=resolve=>resolve({data:[],error:null})
    const db={from:table=>{calls.push(['from',table]);return query}}
    await privateContext({kind,answer:'read',query:'%_Klient\\',status:'unpaid',user_id:'victim'},'verified-user',async()=>db)
    assert(calls.some(c=>c[0]==='eq'&&c[1]==='user_id'&&c[2]==='verified-user'))
    assert(!JSON.stringify(calls).includes('victim'))
    assert(calls.some(c=>c[0]==='limit'&&c[1]<=51))
    if(kind==='find_customer') assert(calls.some(c=>c[0]==='ilike'&&c[2]==='%Klient%'))
  }
  await assert.rejects(privateContext({kind:'answer',answer:'read'},'verified-user',noCall),{code:'INVALID_REQUEST'})
})
test('Quota failures fail closed, identities are hashed, and only boolean true permits spending', async () => {
  await assert.rejects(consumeQuota('user:test',async()=>({rpc:async()=>({data:null,error:{code:'PGRST202'}})})),{code:'MIGRATION_REQUIRED'})
  for (const result of [{error:{message:'missing migration'},data:null},{error:null,data:null},{error:null,data:false},{error:null,data:true}]) {
    const call=consumeQuota('user:private-id',async()=>({rpc:async(name,args)=>{
      assert.equal(name,'consume_faktik_quota');assert.match(args.p_identity,/^[a-f0-9]{64}$/);assert(!JSON.stringify(args).includes('private-id'));return result
    }}))
    if(result.error||result.data===null)await assert.rejects(call,{code:'QUOTA_UNAVAILABLE'})
    else assert.equal(await call,result.data)
  }
})
test('NVIDIA cannot pretend to search without grounding; Google search receives no private conversation', async () => {
  await assert.rejects(answerAssistant(input('Nová pravidla DPH'),{...deps,config:nvidia(async()=>response({kind:'search_web',answer:'Hledám',query:'VAT rules 2026'})),consumeQuota:async()=>true}),{code:'SEARCH_UNAVAILABLE'})
  let calls=0
  const config={apiKey:'test-only-search-key',model:'test-model',fetcher:async(url,options)=>{
    calls++;const body=JSON.parse(options.body);assert.deepEqual(body.contents[0].parts,[{text:'VAT rules 2026'}]);assert.deepEqual(body.tools,[{google_search:{}}])
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'Verified answer'}]},groundingMetadata:{groundingChunks:[{web:{uri:'https://gov.example/rules',title:'Rules'}},{web:{uri:'javascript:bad'}}]}}]}))
  }}
  const result=await groundedSearch(config,'VAT rules 2026','en');assert.equal(result.citations.length,1)
  await assert.rejects(groundedSearch(config,'customer@example.test invoice 123456','en'),{code:'INVALID_REQUEST'});assert.equal(calls,1)
  assert.equal(safeCitation('http://example.test'),null);assert.equal(safeCitation('https://localhost/'),null);assert.equal(safeCitation('https://u:p@example.test'),null)
})
test('Vision sends only a bounded document to the exact NVIDIA endpoint and preserves original-language fields', async () => {
  const bytes=new Uint8Array([255,216,255,0])
  const config=nvidia(async(url,options)=>{
    const body=JSON.parse(options.body)
    assert.equal(body.model,'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning')
    assert.equal(body.messages[1].content[1].image_url.url,'data:image/jpeg;base64,/9j/AA==')
    assert(body.messages[0].content.includes('Never translate'));assert(body.max_tokens<65536)
    return response({text:'Müller GmbH\nGesamt EUR 1.234,56',vendor:'Müller GmbH',date:'2026-10-18',amount:1234.56,currency:'EUR'})
  })
  const result=await recognizeReceipt(config,bytes,'image/jpeg')
  assert.equal(result.receipt.amount,1234.56);assert.equal(result.receipt.currency,'EUR');assert.equal(result.receipt.vendor,'Müller GmbH');assert(result.text.includes('Gesamt'));assert(result.currencyDetected)
  assert(!validReceiptImage(bytes,'image/png'));assert(!validReceiptImage(new Uint8Array(3*1024*1024+1),'image/jpeg'))
  await assert.rejects(recognizeReceipt(config,bytes,'image/svg+xml'),NvidiaError)
})
test('Uncertain vision fields stay unknown, invalid dates and malformed financial values are rejected', () => {
  const base={text:'Unreadable amount',vendor:null,date:null,amount:null,currency:null}
  const result=parseVisionReceipt({...base,date:'2026-02-30'})
  assert.equal(result.receipt.date,null);assert.equal(result.receipt.amount,null);assert.equal(result.currencyDetected,false)
  for (const amount of [-1,Infinity,'1,234.56',undefined]) assert.throws(()=>parseVisionReceipt({...base,amount}),{code:'PROVIDER_ERROR'})
  assert.throws(()=>parseVisionReceipt({...base,text:''}),{code:'PROVIDER_ERROR'})
})
test('Body limits apply to streamed requests even with a false or absent Content-Length', async () => {
  const req = new Request('https://fakturo.online/api',{method:'POST',body:'123456'})
  assert.equal(await readBoundedBody(req,5),null)
  assert.equal(new TextDecoder().decode(await readBoundedBody(new Request('https://fakturo.online/api',{method:'POST',body:'123'}),5)),'123')
})
test('Origin uses the public Host behind Next proxies, rejects foreign/null origins and production HTTP', () => {
  const request = (origin,host='fakturo.online') => new Request('http://localhost:3000/api/assistant/chat',{headers:{origin,host}})
  assert(isSameOriginRequest(request('https://fakturo.online')))
  assert(!isSameOriginRequest(request('https://attacker.test')))
  assert(!isSameOriginRequest(request('null')))
  assert(!isSameOriginRequest(request('https://fakturo.online/path')))
  const saved=process.env.NODE_ENV
  try {
    process.env.NODE_ENV='development';assert(isSameOriginRequest(request('http://127.0.0.1:3000','127.0.0.1:3000')))
    process.env.NODE_ENV='production';assert(!isSameOriginRequest(request('http://fakturo.online')))
  }finally{if(saved===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=saved}
})
test('Chat defaults to the working Omni model and migrates the retired Nano override; Gemini remains explicit', () => {
  const keys=['NVIDIA_API_KEY','NVIDIA_CHAT_MODEL','GEMINI_API_KEY','GOOGLE_API_KEY','GEMINI_MODEL','FAKTIK_CHAT_PROVIDER','FAKTIK_RETRIEVAL'];const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]))
  try {
    for(const key of keys)delete process.env[key]
    assert.equal(assistantConfig(),null)
    process.env.NVIDIA_API_KEY='test-only-nvidia';assert.equal(assistantConfig().provider,'nvidia')
    assert.equal(assistantConfig().model,'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning')
    assert.equal(assistantConfig().retrieval,undefined)
    process.env.NVIDIA_CHAT_MODEL=' nvidia/nemotron-3-nano-30b-a3b '
    assert.equal(assistantConfig().model,'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning')
    process.env.NVIDIA_CHAT_MODEL='nvidia/custom-available-chat'
    assert.equal(assistantConfig().model,'nvidia/custom-available-chat')
    delete process.env.NVIDIA_CHAT_MODEL
    process.env.GEMINI_API_KEY='test-only-gemini';assert.equal(assistantConfig().provider,'nvidia')
    assert.equal(assistantConfig().searchConfig.apiKey,'test-only-gemini')
    process.env.FAKTIK_CHAT_PROVIDER='gemini';assert.equal(assistantConfig().provider,'gemini')
    process.env.GOOGLE_API_KEY='  test-only-google  ';assert.equal(assistantConfig().apiKey,'test-only-gemini')
    delete process.env.GEMINI_API_KEY
    assert.equal(assistantConfig().provider,'gemini');assert.equal(assistantConfig().apiKey,'test-only-google')
    process.env.GEMINI_MODEL='  custom-gemini-model  ';assert.equal(assistantConfig().model,'custom-gemini-model')
    process.env.GEMINI_MODEL=' ';assert.equal(assistantConfig().model,'gemini-3.1-flash-lite')
    delete process.env.GOOGLE_API_KEY
    assert.equal(assistantConfig(),null)
    process.env.FAKTIK_CHAT_PROVIDER='nvidia'
    assert.equal(assistantConfig().provider,'nvidia')
    process.env.FAKTIK_RETRIEVAL='local';assert.equal(assistantConfig().retrieval,undefined)
    process.env.FAKTIK_CHAT_PROVIDER='invalid';assert.equal(assistantConfig(),null)
  } finally { for(const key of keys) if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key] }
})
