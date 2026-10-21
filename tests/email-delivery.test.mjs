import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const copy = value => JSON.parse(JSON.stringify(value))
function compile(file,mocks,globals={}) {
  const module={exports:{}}
  const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}}).outputText
  vm.runInNewContext(source,{module,exports:module.exports,require:name=>name in mocks?mocks[name]:name.startsWith('node:')?require(name):(()=>{throw Error(name)})(),process:{env:{RESEND_API_KEY:'fixture'}},console:{error(){}},Buffer,AbortSignal,Request,Response,URL,...globals})
  return module.exports
}
function fixture() {
  let leased=false, finished=false, loseFinish=false, tooLarge=false, failPdf=false, failProvider=false, renders=0
  const sends=[], outcomes=[]
  const job={id:'outbox_fixture',invoice_id:'invoice_fixture',user_id:'owner_fixture',recipient:'client@example.test',payload:null}
  const invoice={id:job.invoice_id,user_id:job.user_id,status:'sent',invoice_number:'Fixture',sender_name:'Sender',sender_email:'sender@example.test',invoice_items:[{description:'Work'}]}
  const db={
    from(table) {
      return {
        select(){return this},
        eq(field,value){if(table==='invoices'&&field==='user_id')assert.equal(value,job.user_id);return this},
        in(){return this},lte(){return this},order(){return this},limit(){return this},
        single:async()=>({data:invoice,error:null}),
        then(resolve){return Promise.resolve({data:finished?[]:[{id:job.id,payload:job.payload}],error:null}).then(resolve)},
      }
    },
    async rpc(name,input) {
      if(name==='claim_invoice_email'){if(leased||finished)return{data:null};leased=true;return{data:copy(job)}}
      if(name==='prepare_invoice_email'){job.payload??=copy(input.p_payload);return{data:copy(job.payload)}}
      if(name==='begin_invoice_email_delivery')return{data:copy(job.payload)}
      if(name==='finish_invoice_email'){if(loseFinish)return{error:{code:'XX000'}};outcomes.push(input.p_outcome);finished=input.p_outcome==='sent';leased=false;return{data:true}}
      throw Error(name)
    },
  }
  const mocks={
    '@/lib/supabase':{createServiceClient:()=>db},
    '@/lib/pdfBrowser':{renderPdfFromHtml:async()=>{renders++;if(failPdf)throw Error('Fixture PDF failure');return tooLarge?new Uint8Array(2*1024*1024+1):Buffer.from('%PDF-1.4 fixture')}},
    '@/lib/invoiceRender':{prepareInvoiceDocument:async(inv,items)=>{assert.equal(inv.user_id,job.user_id);assert.equal(items[0].description,'Work');return{html:'<p>Fixture</p>',ctx:{locale:'cs'},fileName:'fixture.pdf'}},invoiceEmail:()=>({subject:'Fixture',bodyHtml:'Fixture body'})},
    '@/lib/emailTemplate':{renderBrandedEmail:()=>'<p>Fixture email</p>'},
    '@/lib/userCountry':{getUserRegion:async user=>{assert.equal(user,job.user_id);return{locale:'cs'}}},
    resend:{Resend:function(){
      return {emails:{send:async(payload,options)=>{
        sends.push(copy({payload,key:options.idempotencyKey}))
        return failProvider?{error:{name:'timeout'}}:{data:{id:'email_fixture'}}
      }}}
    }},
  }
  return{lib:compile('src/lib/invoiceEmailDelivery.ts',mocks),job,sends,outcomes,getRenders:()=>renders,loseFinish:()=>{loseFinish=true},tooLarge:()=>{tooLarge=true},failPdf:()=>{failPdf=true},failProvider:()=>{failProvider=true},recover:()=>{loseFinish=false;leased=false}}
}

test('initial recurring email freezes the PDF as bounded base64 and sends with a durable operation key',async()=>{
  const f=fixture()
  assert.equal((await f.lib.runInvoiceEmailOutbox()).sent,1)
  assert.equal(f.sends[0].key,'recurring-invoice/outbox_fixture')
  assert.equal(f.sends[0].payload.attachments[0].content,Buffer.from('%PDF-1.4 fixture').toString('base64'))
  assert.deepEqual(f.outcomes,['sent'])
})

test('PDF rendering/size failure remains queued and never calls the provider',async()=>{
  for(const failure of ['failPdf','tooLarge']) {
    const f=fixture();f[failure]()
    assert.equal((await f.lib.runInvoiceEmailOutbox()).failed,1)
    assert.equal(f.sends.length,0);assert.deepEqual(f.outcomes,['retry'])
  }
})

test('an ambiguous accepted email retries identical bytes/key without rerendering the invoice',async()=>{
  const f=fixture();f.loseFinish()
  await assert.rejects(f.lib.runInvoiceEmailOutbox(),/EMAIL_DATABASE_UNAVAILABLE/)
  f.recover();await f.lib.runInvoiceEmailOutbox()
  assert.equal(f.getRenders(),1)
  assert.deepEqual(f.sends[0],f.sends[1])
})

test('provider failure is queued and concurrent workers share the claim',async()=>{
  const f=fixture()
  const result=await Promise.all([f.lib.runInvoiceEmailOutbox(),f.lib.runInvoiceEmailOutbox()])
  assert.equal(f.sends.length,1);assert.equal(result.reduce((sum,r)=>sum+r.sent,0),1)
  const failed=fixture();failed.failProvider()
  assert.equal((await failed.lib.runInvoiceEmailOutbox()).failed,1);assert.deepEqual(failed.outcomes,['retry'])
})

test('scheduler worker rejects forged/replayed tokens before draining any email queue',async()=>{
  let valid=true,calls=0
  const route=compile('src/app/api/cron/email-delivery/route.ts',{'next/server':{NextResponse:{json:(body,init)=>Response.json(body,init)}},'@/lib/supabase':{createServiceClient:()=>({rpc:async()=>{const data=valid;valid=false;return{data}}})},'@/lib/emailDelivery':{runEmailDelivery:async()=>{calls++;return{sent:1}}}})
  const request=token=>new Request('https://example.test/api/cron/email-delivery',{method:'POST',headers:{'x-fakturo-delivery-token':token}})
  assert.equal((await route.POST(request('bad'))).status,401)
  assert.equal(calls,0)
  assert.equal((await route.POST(request('a'.repeat(64)))).status,200)
  assert.equal((await route.POST(request('a'.repeat(64)))).status,401)
  assert.equal(calls,1)
})

test('manual queue status is admin-only, aggregate-only and does not mark absent scheduling as enabled',async()=>{
  let userId=null,email='viewer@example.test',reads=0,drains=0
  const overview={scheduled:false,pending:2,uncertain:1,failed:1,lastWorkerAt:null}
  const route=compile('src/app/api/admin/send-reminders/route.ts',{
    'next/server':{NextResponse:{json:(body,init)=>Response.json(body,init)}},
    '@clerk/nextjs/server':{auth:async()=>({userId})},
    '@/lib/supabase':{createServiceClient:()=>({from:()=>({select(){return this},eq(){return this},single:async()=>({data:{email},error:null})}),rpc:async()=>{reads++;return{data:overview}}})},
    '@/lib/stripe':{isAdmin:value=>value==='admin@example.test'},
    '@/lib/reminders':{runReminders:async()=>{drains++;return{sent:1,failed:1}}},
    '@/lib/invoiceEmailDelivery':{runInvoiceEmailOutbox:async()=>{drains++;return{sent:2,failed:0}}},
    '@/lib/ai/origin':{isSameOriginRequest:req=>req.headers.get('origin')===new URL(req.url).origin},
  })
  assert.equal((await route.GET()).status,401)
  userId='viewer';assert.equal((await route.GET()).status,403);assert.equal(reads,0)
  email='admin@example.test'
  const status=await route.GET()
  assert.equal(status.headers.get('Cache-Control'),'private, no-store')
  assert.deepEqual(await status.json(),overview)
  const request=origin=>new Request('https://example.test/api/admin/send-reminders',{method:'POST',headers:{Origin:origin}})
  assert.equal((await route.POST(request('https://attacker.test'))).status,403)
  assert.equal(drains,0)
  const manual=await route.POST(request('https://example.test'))
  assert.deepEqual(await manual.json(),{sent:1,invoiceSent:2,failed:1})
  assert.equal(drains,2)
})

test('the actual manual-drain button rejects malformed 200 responses and reports reminder/invoice/retry counts',async()=>{
  const copyModule=compile('src/lib/email-delivery-copy.ts',{})
  for(const body of [null,{}, {sent:0}, {sent:1,invoiceSent:-1,failed:0}, {sent:1,invoiceSent:2,failed:'0'}, {sent:1,invoiceSent:2,failed:3}]) {
    let cursor=0
    const slots=[]
    const jsx=(type,props)=>({type,props})
    const component=compile('src/components/SendRemindersButton.tsx',{
      react:{useState:initial=>{const index=cursor++;if(!(index in slots))slots[index]=initial;return[slots[index],value=>{slots[index]=typeof value==='function'?value(slots[index]):value}]},useCallback:fn=>fn,useEffect:()=>{}},
      'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:'fragment'},
      'next-intl':{useLocale:()=> 'cs',useTranslations:()=>key=>key},
      'lucide-react':{Send:'send-icon'},
      '@/lib/email-delivery-copy':copyModule,
    },{fetch:async(_url,init)=>Response.json(init?.method==='POST'?body:{scheduled:true,pending:0,uncertain:0,failed:0})})
    const render=()=>{cursor=0;return component.SendRemindersButton()}
    const findButton=node=>!node||typeof node!=='object'?null:node.type==='button'?node:(Array.isArray(node.props?.children)?node.props.children:[node.props?.children]).map(findButton).find(Boolean)
    const text=node=>node==null?'':typeof node==='string'||typeof node==='number'?String(node):Array.isArray(node)?node.map(text).join(' '):text(node.props?.children)
    await findButton(render()).props.onClick()
    const output=text(render())
    if(body?.sent===1&&body?.invoiceSent===2&&body?.failed===3)assert.match(output,/Odesláno: 1 upomínek a 2 faktur\. K opakování: 3\./)
    else {assert.match(output,/Výsledek odesílání se nepodařilo ověřit/);assert(!output.includes('Odesláno:'))}
  }
})

test('automatic and admin drains start both independent queues before awaiting a slow reminder delivery',async()=>{
  let release,invoiceStarted=false
  const gate=new Promise(resolve=>{release=resolve})
  const automatic=compile('src/lib/emailDelivery.ts',{
    '@/lib/reminders':{deliverReminderOutbox:async()=>{await gate;return{sent:1,failed:0}}},
    '@/lib/invoiceEmailDelivery':{runInvoiceEmailOutbox:async()=>{invoiceStarted=true;return{sent:2,failed:0}}},
  })
  const pending=automatic.runEmailDelivery()
  await Promise.resolve();assert.equal(invoiceStarted,true)
  release();assert.equal((await pending).sent,3)

  let releaseAdmin,adminInvoiceStarted=false
  const adminGate=new Promise(resolve=>{releaseAdmin=resolve})
  const route=compile('src/app/api/admin/send-reminders/route.ts',{
    'next/server':{NextResponse:{json:(body,init)=>Response.json(body,init)}},
    '@clerk/nextjs/server':{auth:async()=>({userId:'admin'})},
    '@/lib/supabase':{createServiceClient:()=>({from:()=>({select(){return this},eq(){return this},single:async()=>({data:{email:'admin@example.test'}})})})},
    '@/lib/stripe':{isAdmin:()=>true},
    '@/lib/ai/origin':{isSameOriginRequest:()=>true},
    '@/lib/reminders':{runReminders:async()=>{await adminGate;return{sent:1,failed:0}}},
    '@/lib/invoiceEmailDelivery':{runInvoiceEmailOutbox:async()=>{adminInvoiceStarted=true;return{sent:2,failed:0}}},
  })
  const adminPending=route.POST(new Request('https://example.test/api/admin/send-reminders',{method:'POST'}))
  for(let turn=0;turn<8;turn++)await Promise.resolve()
  assert.equal(adminInvoiceStarted,true)
  releaseAdmin();assert.deepEqual(await(await adminPending).json(),{sent:1,invoiceSent:2,failed:0})
})
