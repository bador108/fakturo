import { createHash } from 'node:crypto'
import { AssistantError } from './gemini'
import type { ModelAction } from './types'
export async function consumeQuota(identity: string, getDb = async () => (await import('@/lib/supabase')).createServiceClient()): Promise<boolean> {
  try {
  const db = await getDb()
  const dayLimit = Number(process.env.FAKTIK_DAILY_LIMIT ?? 200)
  const { data, error } = await db.rpc('consume_faktik_quota', {
    p_identity: createHash('sha256').update(identity).digest('hex'),
    p_hour_limit: 20,
    p_day_limit: Number.isInteger(dayLimit) && dayLimit >= 1 && dayLimit <= 10000 ? dayLimit : 200,
  })
  // Missing migration/database access must never make a paid public API unlimited.
  if (error?.code === 'PGRST202' || error?.code === '42883') throw new AssistantError('MIGRATION_REQUIRED', 503)
  if (error || typeof data !== 'boolean') throw new AssistantError('QUOTA_UNAVAILABLE', 503)
  return data
  } catch (error) {
    if (error instanceof AssistantError) throw error
    throw new AssistantError('QUOTA_UNAVAILABLE', 503)
  }
}
export async function lookupCompany(ico: string): Promise<unknown> {
  if (!/^\d{6,8}$/.test(ico)) throw new AssistantError('INVALID_REQUEST', 400)
  const response = await fetch(`https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/${ico}`, {headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(8000)})
  if (!response.ok) return {found:false,source:'ARES'}
  const data = await response.json() as {obchodniJmeno?:string;dic?:string;sidlo?:{nazevUlice?:string;cisloDomovni?:number;nazevObce?:string;psc?:number}}
  return {found:true,source:'ARES',client_name:data.obchodniJmeno??'',client_ico:ico,client_dic:data.dic??'',client_country:'CZ',client_address:[data.sidlo?.nazevUlice,data.sidlo?.cisloDomovni].filter(Boolean).join(' '),client_city:data.sidlo?.nazevObce??'',client_zip:String(data.sidlo?.psc??'')}
}
// The principal is supplied by verified Clerk auth, never by model/request arguments.
export async function privateContext(action: ModelAction, userId: string | null, getDb = async () => (await import('@/lib/supabase')).createServiceClient()): Promise<unknown|null> {
  if (!userId) return null
  if (action.kind !== 'find_customer' && action.kind !== 'list_invoices') throw new AssistantError('INVALID_REQUEST', 400)
  const db=await getDb()
  if(action.kind==='find_customer') {
    const query=(action.query??'').replace(/[%_\\]/g,'').slice(0,100)
    if(!query)return {customers:[]}
    const {data,error}=await db.from('clients').select('id,name,ico,dic,address,city,zip,country,email').eq('user_id',userId).ilike('name',`%${query}%`).limit(10)
    if(error)throw new AssistantError('PROVIDER_ERROR',502)
    return {customers:data??[],limit:10}
  }
  let query=db.from('invoices').select('id,invoice_number,client_name,status,due_date,total,currency').eq('user_id',userId)
  if(action.status==='paid')query=query.eq('status','paid')
  else if(action.status==='overdue')query=query.in('status',['sent','overdue']).lt('due_date',new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Prague'}).format(new Date()))
  else if(action.status==='unpaid')query=query.in('status',['sent','overdue'])
  const {data,error}=await query.order('due_date',{ascending:false}).limit(51)
  if(error)throw new AssistantError('PROVIDER_ERROR',502)
  return {invoices:data?.slice(0,50)??[],truncated:(data?.length??0)>50,note:'Amounts keep their original currencies. This is a bounded list, not a complete accounting total.'}
}
