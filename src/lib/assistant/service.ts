import { ASSISTANT_LOCALES, type AssistantLocale, type AssistantMessage, type AssistantReply, type ModelAction } from './types'
import { directKnowledgeAnswer, pricingKnowledge, productKnowledge } from './knowledge'
import { retrieveAssistantKnowledge } from './retrieval'
import { AssistantError, generateAction, searchWeb, type AssistantConfig } from './model'
export { AssistantError }
export function parseAssistantRequest(value: unknown): {locale:AssistantLocale;messages:AssistantMessage[]} {
 if(!value||typeof value!=='object')throw new AssistantError('INVALID_REQUEST',400)
 const raw=value as Record<string,unknown>
 if(!ASSISTANT_LOCALES.includes(raw.locale as AssistantLocale)||!Array.isArray(raw.messages)||raw.messages.length<1||raw.messages.length>10)throw new AssistantError('INVALID_REQUEST',400)
 const messages:AssistantMessage[]=raw.messages.map(item=>{
  if(!item||typeof item!=='object'||!['user','assistant'].includes(item.role)||typeof item.content!=='string'||!item.content.trim()||item.content.length>6000)throw new AssistantError('INVALID_REQUEST',400)
  return {role:item.role,content:item.content.trim()}
 })
 if(messages.at(-1)?.role!=='user'||messages.reduce((n,m)=>n+m.content.length,0)>20000)throw new AssistantError('INVALID_REQUEST',400)
 return {locale:raw.locale as AssistantLocale,messages}
}
export interface AssistantDependencies {
 config: AssistantConfig | null
 consumeQuota: ()=>Promise<boolean>
 lookupCompany: (ico:string)=>Promise<unknown>
 privateContext: (action:ModelAction)=>Promise<unknown|null>
 signInMessage: string
}
export async function answerAssistant(input: ReturnType<typeof parseAssistantRequest>, deps:AssistantDependencies):Promise<AssistantReply> {
 const deadline=Date.now()+55_000
 const question=input.messages.at(-1)!.content
 const direct=directKnowledgeAnswer(question,input.locale,input.messages)
 if(direct)return direct
 if(!deps.config)throw new AssistantError('MODEL_NOT_CONFIGURED',503)
 if(!await deps.consumeQuota())throw new AssistantError('RATE_LIMIT',429)
 const configured=deps.config
 const modelConfig=():AssistantConfig=>{
  const remaining=deadline-Date.now()
  if(remaining<1000)throw new AssistantError('PROVIDER_ERROR',502)
  return {...configured,timeoutMs:remaining}
 }
 const retrieved=await retrieveAssistantKnowledge(question,input.locale,deps.config.retrieval)
 const context={product:productKnowledge(input.locale),knowledge:retrieved,pricing:pricingKnowledge}
 let action=await generateAction(modelConfig(),input.messages,input.locale,context)
 if(action.kind==='search_web')return {source:deps.config.provider,...await searchWeb(modelConfig(),action.query!,input.locale)}
 if(['lookup_company','find_customer','list_invoices'].includes(action.kind)) {
  if(deadline-Date.now()<12_000)throw new AssistantError('PROVIDER_ERROR',502)
  const toolData=action.kind==='lookup_company'?await deps.lookupCompany(action.ico!):await deps.privateContext(action)
  if(toolData===null)return {answer:deps.signInMessage,source:deps.config.provider,citations:[]}
  action=await generateAction(modelConfig(),input.messages,input.locale,{...context,tool:{kind:action.kind,data:toolData}},true)
 }
 if(action.kind!=='answer'&&action.kind!=='prepare_invoice')throw new AssistantError('PROVIDER_ERROR',502)
 return {answer:action.answer,source:deps.config.provider,citations:retrieved.slice(0,2).map(c=>({title:c.title,url:c.url})),...(action.draft?{draft:action.draft}:{})}
}
