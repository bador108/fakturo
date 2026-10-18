import data from './knowledge.json'
import { assistantCopy } from './copy'
import type { AssistantLocale, AssistantReply } from './types'
interface Chunk { title: string; text: string; url: string; question?: string }
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), ' ').trim()
const routeFor = (namespace: string) => ({ featuresPage:'/funkce',pricingPage:'/cenik',plans:'/cenik',aboutPage:'/o-nas',contactPage:'/kontakt',generator:'/generator',recurringPage:'/pravidelne-fakturace',invoiceForm:'/generator',settings:'/settings',settingsPage:'/settings',bankUpload:'/invoices',importPage:'/import',accountantPage:'/cenik' }[namespace] ?? '/')
const href = (locale: AssistantLocale, route: string) => `https://fakturo.online${locale === 'cs' ? '' : `/${locale}`}${route === '/' ? '' : route}`
const cache = new Map<AssistantLocale, Chunk[]>()
export function knowledgeChunks(locale: AssistantLocale): Chunk[] {
  const cached = cache.get(locale)
  if (cached) return cached
  const chunks: Chunk[] = []
  function walk(value: unknown, key: string, namespace: string) {
    if (/placeholder|example|sample/i.test(key)) return
    if (Array.isArray(value)) { value.forEach((v, index) => walk(v, `${key}.${index}`, namespace)); return }
    if (value && typeof value === 'object') {
      const obj = value as Record<string, unknown>
      if (typeof obj.q === 'string' && typeof obj.a === 'string') {
        chunks.push({ title: obj.q, question: obj.q, text: obj.a, url: href(locale, routeFor(namespace)) }); return
      }
      const lines = Object.entries(obj).filter(([,v])=>typeof v === 'string' && !/[{}]/.test(v as string)).map(([k,v])=>`${k}: ${v}`)
      if (lines.join('\n').length > 65) chunks.push({ title: key, text: lines.join('\n').slice(0, 3500), url: href(locale, routeFor(namespace)) })
      for (const [child,v] of Object.entries(obj)) if (v && typeof v === 'object') walk(v, `${key}.${child}`, namespace)
    }
  }
  for (const [namespace, value] of Object.entries(data.locales[locale])) walk(value, namespace, namespace)
  for (const custom of data.custom as { locale?: string; title?: string; text?: string; url?: string }[]) {
    if ((!custom.locale || custom.locale === locale) && typeof custom.text === 'string') chunks.push({ title: custom.title ?? 'Fakturo', text: custom.text.slice(0,3500), url: safeCitation(custom.url) ?? href(locale,'/') })
  }
  cache.set(locale, chunks)
  return chunks
}
export function safeCitation(url: unknown): string | null {
  if (typeof url !== 'string' || url.length > 2048) return null
  try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password && !/^(localhost|127\.|0\.|\[::1\])/.test(u.hostname) ? u.href : null } catch { return null }
}
export function directKnowledgeAnswer(question: string, locale: AssistantLocale): AssistantReply | null {
  const chunks = knowledgeChunks(locale)
  const key = normalize(question)
  const match = key === normalize(assistantCopy(locale).question)
    ? chunks.find(c=>!!c.question)
    : chunks.find(c=>c.question && normalize(c.question) === key)
  return match ? { answer: match.text, source: 'knowledge', citations: [{ title: match.title, url: match.url }] } : null
}
export function retrieveKnowledge(question: string, locale: AssistantLocale): Chunk[] {
  const terms = Array.from(new Set(normalize(question).split(' ').filter(t=>t.length > 2)))
  return knowledgeChunks(locale).map((chunk, order)=>{
    const title = normalize(chunk.title), body = normalize(chunk.text)
    const score = terms.reduce((n,t)=>n+(title.includes(t)?4:0)+(body.includes(t)?1:0),0)
    return { chunk, score, order }
  }).sort((a,b)=>b.score-a.score||a.order-b.order).slice(0,5).map(row=>row.chunk)
}
export const pricingKnowledge = data.pricing
