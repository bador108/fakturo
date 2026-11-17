import data from './knowledge.json'
import { assistantCopy } from './copy'
import help from './product-help.json'
import { PRICES, FEATURES } from '../pricing'
import { featureHelpEntries } from './feature-help'
import type { AssistantLocale, AssistantReply, AssistantMessage } from './types'
export interface Chunk { title: string; text: string; url: string; question?: string }
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(new RegExp('[^\\p{L}\\p{N}]+', 'gu'), ' ').trim()
const routeFor = (namespace: string) => ({ featuresPage:'/funkce',pricingPage:'/cenik',plans:'/cenik',aboutPage:'/o-nas',contactPage:'/kontakt',generator:'/faktura-online-zdarma',recurringPage:'/pravidelne-fakturace',invoiceForm:'/faktura-online-zdarma',settings:'/settings',settingsPage:'/settings',bankUpload:'/invoices',importPage:'/import',accountantPage:'/cenik' }[namespace] ?? '/')
const href = (locale: AssistantLocale, route: string) => `https://fakturo.online${locale === 'cs' ? '' : `/${locale}`}${route === '/' ? '' : route}`
const cache = new Map<AssistantLocale, Chunk[]>()
export function knowledgeChunks(locale: AssistantLocale): Chunk[] {
  const cached = cache.get(locale)
  if (cached) return cached
  const chunks: Chunk[] = [{ title: 'Fakturo', text: help[locale].aboutAnswer, url: href(locale, '/') }]
  for (const entry of featureHelpEntries(locale)) {
    chunks.push({ title: entry.title, question: entry.questions[0], text: entry.answer, url: href(locale, entry.route) })
  }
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
const tiers = ['free', 'start', 'pro'] as const
function productAnswer(question: string, locale: AssistantLocale, messages: AssistantMessage[]): AssistantReply | null {
  const copy = help[locale], labels = data.locales[locale].plans
  const clean = (text: string) => normalize(text).replace(/\b(prosim|please|bitte|merci|por favor|per favore|prosze|alsjeblieft)\b/g, '').replace(/\s+/g, ' ').trim()
  const key = clean(question)
  const matches = (phrases: string[], value = key) => phrases.some(phrase => clean(phrase) === value)
  const action = (title: string, route: string) => ({ title, url: href(locale, route) })
  const reply = (answer: string, actions: AssistantReply['actions']): AssistantReply => ({ answer, source: 'knowledge', citations: actions ?? [], actions })
  const pricingAction = action(copy.pricingLink, '/cenik')
  const signupAction = action(copy.registerLink, '/sign-up')
  const generatorAction = action(copy.generatorLink, '/faktura-online-zdarma')
  if (matches(copy.about)) return reply(copy.aboutAnswer, [generatorAction, action(copy.featuresLink, '/funkce')])
  if (matches(copy.guide) || key === clean(assistantCopy(locale).question)) return reply(copy.guideAnswer, [generatorAction, signupAction])
  if (matches(copy.overview)) {
    const capabilities = featureHelpEntries(locale).find(entry => entry.id === 'capabilities')
    return reply(capabilities?.answer ?? copy.overviewAnswer, [action(copy.featuresLink, '/funkce'), pricingAction, generatorAction])
  }
  if (matches(copy.hello)) return reply(assistantCopy(locale).welcome, [generatorAction, pricingAction])
  if (matches(copy.matching) || key === clean(labels.features.bankMatching)) return reply(data.locales[locale].bankUpload.intro, [action(labels.features.bankMatching, '/invoices')])

  const withoutAnnual = copy.annual.map(clean).sort((a,b) => b.length-a.length).reduce((text,phrase) => (` ${text} `).replace(` ${phrase} `, ' ').trim(), key)
  const withoutAnd = (text: string) => text.replace(/^(a|and|und|et|y|e|i|en|aj) /, '')
  const selected = tiers.find(tier => [tier, clean(labels[tier].name)].includes(withoutAnd(withoutAnnual)))
    ?? tiers.find(tier => copy.pricing.some(phrase => phrase.includes('fakturo') && clean(phrase.replace('fakturo',labels[tier].name)) === withoutAnnual))
  const followup = ['co je v nem','co obsahuje','co za to dostanu','what is included','what do i get'].includes(key)
  const previous = followup ? [...messages].reverse().find(m => m.role === 'user' && clean(m.content) !== key) : undefined
  const previousTier = previous ? tiers.find(tier => clean(previous.content).split(' ').includes(clean(labels[tier].name))) : undefined
  const priceQuestion = matches(copy.pricing) || matches(copy.pricing,withoutAnnual) || matches(copy.annual) || matches(copy.free) || !!selected || (followup && !!previousTier)
  if (!priceQuestion) return null
  const selectedTier = selected ?? previousTier ?? (matches(copy.free) ? 'free' : undefined)
  const amount = (value: number) => new Intl.NumberFormat(locale,{style:'currency',currency:'CZK',maximumFractionDigits:0}).format(value)
  const featureKeys = { free:['invoices','clientsFree','pdfEmailQr'],start:['clients','currencies','accounting'],pro:['recurring','reminders','logo'] } as const
  const list = selectedTier ? [selectedTier] : tiers
  const annualRequested = withoutAnnual !== key || matches(copy.annual)
  const lines = list.map(tier => {
    const features = (selectedTier ? featureKeys[tier] : featureKeys[tier].slice(0,2)).map(name => labels.features[name]).join(' · ')
    const price = annualRequested ? PRICES[tier].annual : PRICES[tier].monthly
    const yearly = annualRequested && price > 0 ? `\n${labels.perYear.replace('{amount}',new Intl.NumberFormat(locale).format(price*12))}` : ''
    return `${labels[tier].name} — ${amount(price)}${labels.perMonth}${yearly}\n${features}`
  })
  const answer = [annualRequested ? labels.annually : labels.monthly, lines.join('\n\n'), ...(annualRequested ? [copy.annualNote] : []), ...(locale !== 'cs' ? [labels.currencyNote] : [])].join('\n\n')
  return reply(answer, [pricingAction, signupAction])
}
export function directKnowledgeAnswer(question: string, locale: AssistantLocale, messages: AssistantMessage[] = []): AssistantReply | null {
  const key = normalize(question)
  // Curated aliases are public guides. Account reads and free-form tasks must
  // continue through their scoped tools rather than a vaguely similar FAQ.
  const feature = featureHelpEntries(locale).find(entry => entry.questions.some(alias => normalize(alias) === key))
  if (feature) {
    const link = { title: feature.title, url: href(locale, feature.route) }
    const actions = feature.id === 'capabilities' ? [link, { title: help[locale].pricingLink, url: href(locale, '/cenik') }, { title: help[locale].generatorLink, url: href(locale, '/faktura-online-zdarma') }] : [link]
    return { answer: feature.answer, source: 'knowledge', citations: [link], actions }
  }
  const product = productAnswer(question, locale, messages)
  if (product) return product
  const chunks = knowledgeChunks(locale)
  const exact = chunks.find(c=>c.question && normalize(c.question) === key)
  // Accept a close product FAQ paraphrase, never an unrelated zero-score chunk.
  const stop = new Set(['jak','jake','jaky','jsem','jsou','fakturo','faktura','faktury','funguje','muzu','what','does','fakturo','work','with','have','your','this','that','como','comment','kann','eine','avec'])
  const terms = key.split(' ').filter(t => !stop.has(t) && (t.length>3 || ['qr','dph','vat','iva','tva'].includes(t)))
  const isPrivate = /\d|@|\b(moje|moji|muj|my|mine|meine|mes|mis|mie|mojeho)\b/.test(key)
  const helpQuestion = /^(jak|co|proc|kde|kdy|muzu|mohu|how|what|where|when|can|wie|was|wo|kann|comment|pourquoi|ou|puis|como|que|donde|puedo|come|cosa|posso|jak|czy|gdzie|hoe|wat|waar|kan|como|posso|ako|mozem)\b/.test(key)
  const fuzzy = !isPrivate && ((helpQuestion && terms.length >= 2) || ['qr','qr platba','qr payment','dph','vat','iva','tva','mwst'].includes(key)) ? chunks.filter(c=>c.question).map(chunk => {
    const words = normalize(chunk.question!).split(' ')
    const score = terms.filter(term => words.some(word => term===word || (term.length>4 && word.length>4 && term.slice(0,4)===word.slice(0,4)))).length / terms.length
    return {chunk,score}
  }).filter(item => item.score>=0.75).sort((a,b)=>b.score-a.score)[0]?.chunk : undefined
  const match = exact ?? fuzzy
  return match ? { answer: match.text, source: 'knowledge', citations: [{ title: match.title, url: match.url }] } : null
}
export function retrieveKnowledge(question: string, locale: AssistantLocale, limit = 5): Chunk[] {
  const terms = Array.from(new Set(normalize(question).split(' ').filter(t=>t.length > 2)))
  return knowledgeChunks(locale).map((chunk, order)=>{
    const title = normalize(`${chunk.title} ${chunk.question ?? ''}`), body = normalize(chunk.text)
    const score = terms.reduce((n,t)=>n+(title.includes(t)?4:0)+(body.includes(t)?1:0),0)
    return { chunk, score, order }
  }).sort((a,b)=>b.score-a.score||a.order-b.order).slice(0,limit).map(row=>row.chunk)
}
export const pricingKnowledge = { currency: 'CZK', plans: PRICES, features: FEATURES }
export function productKnowledge(locale: AssistantLocale) {
  return { name: 'Fakturo', description: help[locale].aboutAnswer, assistant: 'Faktík', website: href(locale, '/'), capabilities: featureHelpEntries(locale).find(entry => entry.id === 'capabilities')?.answer }
}
