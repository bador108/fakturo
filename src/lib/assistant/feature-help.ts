import data from './feature-help.json'
import { PRICES } from '../pricing'
import type { AssistantLocale } from './types'

/** Public product guidance only. Account questions must use authenticated tools. */
export interface FeatureHelpEntry {
  id: string
  title: string
  questions: string[]
  answer: string
  /** Existing app route, without the language prefix. May include a section anchor. */
  route: string
  /** Example requests, for discovery/retrieval; these are not static FAQ questions. */
  examples?: string[]
}

/** No knowledge.ts import: both direct answers and retrieval can consume this catalog. */
export function featureHelpEntries(locale: AssistantLocale): FeatureHelpEntry[] {
  const prices: Record<string, number> = {
    startMonthly: PRICES.start.monthly,
    proMonthly: PRICES.pro.monthly,
    startAnnual: PRICES.start.annual,
    proAnnual: PRICES.pro.annual,
  }
  const format = new Intl.NumberFormat(locale)
  return data[locale].map(entry => ({
    ...entry,
    answer: entry.answer.replace(/\{(startMonthly|proMonthly|startAnnual|proAnnual)\}/g, (_, key: string) => format.format(prices[key])),
  }))
}
