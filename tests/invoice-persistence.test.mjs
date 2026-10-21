import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
const require = createRequire(import.meta.url)
function compile(file,mocks={}) {
  const module={exports:{}}
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
    {module,exports:module.exports,require:name=>mocks[name]??require(name),Date,console})
  return module.exports
}
const {advanceRecurrence,nextFutureRecurrence} = compile('src/lib/recurrence.ts')
test('Recurrence retains month-end and leap-day anchors without timezone drift',()=>{
  assert.equal(advanceRecurrence('2026-01-31','monthly'),'2026-02-28')
  assert.equal(advanceRecurrence('2026-02-28','monthly','2026-01-31'),'2026-03-31')
  assert.equal(advanceRecurrence('2026-01-31','quarterly'),'2026-04-30')
  assert.equal(advanceRecurrence('2024-02-29','yearly'),'2025-02-28')
  assert.equal(advanceRecurrence('2027-02-28','yearly','2024-02-29'),'2028-02-29')
  assert.equal(advanceRecurrence('2026-03-26','weekly'),'2026-04-02')
  assert.equal(nextFutureRecurrence('2026-01-31','monthly','2026-10-21'),'2026-10-31')
  assert.equal(nextFutureRecurrence('2026-01-31','monthly','2026-10-31'),'2026-11-30')
})
test('Invoice persistence passes a verified owner and strips item identity fields',async()=>{
  const {saveInvoiceAtomic}=compile('src/lib/invoicePersistence.ts')
  let call
  const db={rpc:async(...args)=>{call=args;return {data:{id:'saved'},error:null}}}
  await saveInvoiceAtomic(db,'verified-owner',{notes:'New'},[{id:'attacker',invoice_id:'other',description:'Item',quantity:2,unit:'h',unit_price:10}], 'invoice')
  assert.equal(call[0],'save_invoice_atomic');assert.equal(call[1].p_user_id,'verified-owner')
  assert.deepEqual(JSON.parse(JSON.stringify(call[1].p_items)),[{position:0,description:'Item',quantity:2,unit:'h',unit_price:10,vat_rate:21}])
})
test('A database failure or unexpected quota response denies public work',async()=>{
  for(const response of [{data:true,error:{message:'failed'}},{data:null,error:null},{data:'true',error:null},new Error('offline')]) {
    const {checkRateLimit}=compile('src/lib/rateLimit.ts',{'@/lib/supabase':{createServiceClient:()=>({rpc:async()=>{if(response instanceof Error)throw response;return response}})}})
    assert.equal(await checkRateLimit('pdf','127.0.0.1',3,1),false)
  }
})
