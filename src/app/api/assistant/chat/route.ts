import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { answerAssistant, parseAssistantRequest, AssistantError } from '@/lib/assistant/service'
import { consumeQuota, lookupCompany, privateContext } from '@/lib/assistant/server-tools'
import { assistantCopy } from '@/lib/assistant/copy'
import { assistantConfig } from '@/lib/assistant/config'
import { readBoundedBody } from '@/lib/ai/body'
import { isSameOriginRequest } from '@/lib/ai/origin'
import { readAccount } from '@/lib/assistant/account-tools'
import { prepareTask } from '@/lib/assistant/task-server'
import { createHash } from 'node:crypto'
import { resolveInvoiceCustomer } from '@/lib/assistant/invoice-context'
export const runtime = 'nodejs'
export const maxDuration = 60
export async function POST(req: Request) {
  try {
    if(!isSameOriginRequest(req))return NextResponse.json({code:'INVALID_REQUEST'},{status:403,headers:{'Cache-Control':'no-store'}})
    const body=await readBoundedBody(req,80000)
    if(!body)return NextResponse.json({code:'INVALID_REQUEST'},{status:413})
    const text=new TextDecoder().decode(body)
    let json:unknown
    try { json=JSON.parse(text) } catch { throw new AssistantError('INVALID_REQUEST',400) }
    const input=parseAssistantRequest(json)
    let principal:Promise<string|null>|undefined
    const userId=()=>principal??(principal=auth().then(session=>session.userId).catch(()=>null))
    const conversationScope=req.headers.get('x-faktik-conversation-scope')
    if(conversationScope!==null) {
      const id=await userId()
      const actual=id?createHash('sha256').update(id).digest('hex'):'anonymous'
      if(conversationScope!==actual)return NextResponse.json({code:'SESSION_CHANGED'},{status:409,headers:{'Cache-Control':'no-store'}})
    }
    const reply=await answerAssistant(input,{
      config:assistantConfig(),
      consumeQuota:async()=>consumeQuota((await userId())?`user:${await userId()}`:`ip:${req.headers.get('x-real-ip')??req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()??'unknown'}`),
      lookupCompany,
      privateContext:async action=>privateContext(action,await userId()),
      signInMessage:assistantCopy(input.locale).signIn,
      getSession:async()=>{const id=await userId();return {authenticated:!!id,...(id?{draftScope:createHash('sha256').update(id).digest('hex')}:{})}},
      readAccount:async action=>readAccount(action,await userId()),
      prepareTask:async(task,locale,messages)=>prepareTask(task,await userId(),locale,messages),
      resolveInvoice:async draft=>{const id=await userId();if(!id)throw new AssistantError('INVALID_REQUEST',401);return (await resolveInvoiceCustomer(draft,id)).draft},
    })
    return NextResponse.json(reply,{headers:{'Cache-Control':'no-store'}})
  } catch(error) {
    const known=error instanceof AssistantError
    if (!known || error.status >= 500) {
      const details=known?error.details:undefined
      const httpStatus=details?.httpStatus
      const reason=details?.reason
      const safeReason=reason&&['HTTP_ERROR','MODEL_RETIRED','TIMEOUT','NETWORK_ERROR','INVALID_RESPONSE','INCOMPLETE_OUTPUT','INVALID_OUTPUT'].includes(reason)?reason:undefined
      console.error('Faktík chat unavailable', {
        code:known?error.code:'PROVIDER_ERROR',
        ...(safeReason?{reason:safeReason}:{}),
        ...(typeof httpStatus==='number'&&Number.isInteger(httpStatus)&&httpStatus>=100&&httpStatus<=599?{httpStatus}:{}),
      })
    }
    return NextResponse.json({code:known?error.code:'PROVIDER_ERROR'},{status:known?error.status:502,headers:{'Cache-Control':'no-store'}})
  }
}
