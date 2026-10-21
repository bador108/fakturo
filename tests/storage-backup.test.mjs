import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { backupStorage, restoreStorage, verifyStorageBackup } from '../scripts/storage-backup.mjs'
const dirs=[]
after(async()=>{for(const dir of dirs)await fs.rm(dir,{recursive:true,force:true})})
async function temp(){const d=await fs.mkdtemp(path.join(os.tmpdir(),'fakturo-storage-'));dirs.push(d);return d}
function source({fail=false}={}) {
  const entries={logos:{'':[{id:null,name:'user_1'}],user_1:[{id:'1',name:'logo.png'}]},receipts:{'':[{id:'2',name:'účtenka.png'},{id:'3',name:'file..txt'}]}}
  const bytes={'logos/user_1/logo.png':Buffer.from([0,1,2,255]),'receipts/účtenka.png':Buffer.from('Doklad č. 1'),'receipts/file..txt':Buffer.from('Original')}
  return {bytes,storage:{listBuckets:async()=>({data:[{id:'logos',name:'logos',public:true},{id:'receipts',name:'receipts',public:false}],error:null}),from:bucket=>({
    list:async(prefix,{offset,limit})=>({data:(entries[bucket][prefix]??[]).slice(offset,offset+limit),error:null}),
    download:async key=>fail?{error:new Error('private provider detail')}:{data:new Blob([bytes[`${bucket}/${key}`]],{type:'image/png'}),error:null},
  })}}
}
function target(){const buckets=[],objects=[];return{buckets,objects,storage:{listBuckets:async()=>({data:[],error:null}),createBucket:async(id,opts)=>{buckets.push({id,...opts});return{error:null}},from:bucket=>({upload:async(key,bytes,options)=>{objects.push({bucket,key,bytes,options});return{error:null}}})}}}
test('Storage backup and restore preserve nested paths, UTF8 names, bytes and bucket access',async()=>{
  const dir=await temp(),client=source()
  assert.deepEqual(await backupStorage(client,dir,{pageSize:1}),{buckets:2,objects:3})
  const manifest=await verifyStorageBackup(dir)
  assert.equal(manifest.objects.length,3)
  const restored=target();assert.deepEqual(await restoreStorage(restored,dir),{buckets:2,objects:3})
  assert.equal(restored.buckets.find(b=>b.id==='receipts').public,false)
  for(const object of restored.objects){assert.deepEqual(object.bytes,client.bytes[`${object.bucket}/${object.key}`]);assert.equal(object.options.upsert,false)}
})
test('A failed download cannot produce a completed manifest',async()=>{
  const dir=await temp();await assert.rejects(backupStorage(source({fail:true}),dir),/DOWNLOAD_FAILED/)
  await assert.rejects(fs.access(path.join(dir,'manifest.json')))
})
test('A damaged object is rejected before any restore writes',async()=>{
  const dir=await temp();await backupStorage(source(),dir)
  const manifest=await verifyStorageBackup(dir)
  await fs.writeFile(path.join(dir,'objects',manifest.objects[0].file),'damaged')
  const restored=target();await assert.rejects(restoreStorage(restored,dir),/INTEGRITY_FAILED/)
  assert.equal(restored.buckets.length,0);assert.equal(restored.objects.length,0)
})
test('Manifest traversal is rejected before reading a path outside the archive',async()=>{
  const dir=await temp();await backupStorage(source(),dir)
  const manifest=await verifyStorageBackup(dir);manifest.objects[0].file='../private'
  await fs.writeFile(path.join(dir,'manifest.json'),JSON.stringify(manifest))
  await assert.rejects(verifyStorageBackup(dir),/INVALID_MANIFEST/)
})
