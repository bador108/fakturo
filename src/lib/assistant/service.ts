import { ASSISTANT_LOCALES, type AssistantLocale, type AssistantMessage, type AssistantReply, type ModelAction } from './types'
import { directKnowledgeAnswer, pricingKnowledge, productKnowledge } from './knowledge'
import { retrieveAssistantKnowledge } from './retrieval'
import { AssistantError, generateAction, searchWeb, type AssistantConfig } from './model'
import { invoiceIntake } from './intake'
import { appLink, taskCopy, type AppTask, type TaskConfirmation } from './tasks'
import { parseAppTask } from './task-validation'
import { TaskError } from './task-server'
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
 getSession?: ()=>Promise<{ authenticated: boolean; draftScope?: string }>
 readAccount?: (action:ModelAction)=>Promise<unknown|null>
 prepareTask?: (task:AppTask, locale:AssistantLocale, messages:AssistantMessage[])=>Promise<TaskConfirmation|null>
}
export async function answerAssistant(input: ReturnType<typeof parseAssistantRequest>, deps:AssistantDependencies):Promise<AssistantReply> {
 const deadline=Date.now()+55_000
 const question=input.messages.at(-1)!.content
 const intake=invoiceIntake(question,input.locale,input.messages)
 if(intake)return intake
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
 const session=await deps.getSession?.()??{authenticated:false}
 const retrieved=await retrieveAssistantKnowledge(question,input.locale,deps.config.retrieval)
 const context={product:productKnowledge(input.locale),knowledge:retrieved,pricing:pricingKnowledge,session:{authenticated:session.authenticated}}
 const tools:{kind:string;data:unknown}[]=[]
 const signIn=():AssistantReply=>({answer:deps.signInMessage,source:configured.provider,citations:[],actions:[{title:deps.signInMessage,url:`https://fakturo.online${input.locale==='cs'?'':`/${input.locale}`}/sign-in`}]})
 for(let step=0;step<3;step++) {
  const action=await generateAction(modelConfig(),input.messages,input.locale,{...context,...(tools.length?{tool:tools.at(-1),tools}:{})},step===2)
  if(action.kind==='search_web')return {source:configured.provider,...await searchWeb(modelConfig(),action.query!,input.locale)}
  if(['lookup_company','find_customer','list_invoices','read_account'].includes(action.kind)) {
   if(step===2||deadline-Date.now()<5000)throw new AssistantError('PROVIDER_ERROR',502)
   let toolData:unknown
   try {toolData=action.kind==='lookup_company'?await deps.lookupCompany(action.ico!):action.kind==='read_account'?await deps.readAccount?.(action)??null:await deps.privateContext(action)}
   catch(error){if(!(error instanceof TaskError))throw error;toolData={error:error.code,note:'No account data was returned. Do not invent records; explain the failure or ask for a more precise target.'}}
   if(toolData===null)return signIn()
   tools.push({kind:action.kind,data:toolData})
   continue
  }
  if(action.kind==='navigate')return {answer:action.answer,source:configured.provider,citations:[],actions:[appLink(input.locale,action.page!,action.id)]}
  if(action.kind==='propose_action') {
   if(!deps.prepareTask)return {answer:taskCopy(input.locale).failed,source:configured.provider,citations:[]}
   try {
    const confirmation=await deps.prepareTask(action.task!,input.locale,input.messages)
    if(!confirmation)return signIn()
    return {answer:taskCopy(input.locale).review,source:configured.provider,citations:[],confirmation}
   } catch(error) {
    if(!(error instanceof TaskError))throw error
    tools.push({kind:'propose_action',data:{error:error.code,note:'The change was not executed. Resolve the missing record/details or plan; never claim success.'}})
    if(step<2)continue
    return {answer:taskCopy(input.locale).failed,source:configured.provider,citations:[]}
   }
  }
  if(action.kind!=='answer'&&action.kind!=='prepare_invoice')throw new AssistantError('PROVIDER_ERROR',502)
  let confirmation:TaskConfirmation|undefined
  if(action.draft&&session.authenticated&&deps.prepareTask) {
   const task=parseAppTask({operation:'create_invoice_draft',payload:action.draft})
   if(task)try {confirmation=await deps.prepareTask(task,input.locale,input.messages)??undefined}catch(error){if(!(error instanceof TaskError))throw error}
  }
  return {answer:action.answer,source:configured.provider,citations:[],...(action.draft?{draft:action.draft,draftInAccount:session.authenticated,draftScope:session.draftScope}:{}),...(confirmation?{confirmation}:{})}
 }
 throw new AssistantError('PROVIDER_ERROR',502)
}
