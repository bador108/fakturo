import type { Locale } from '@/lib/countries'
import cs from './messages/cs.json'

export type Messages = typeof cs

type Tree = { [key: string]: string | unknown[] | Tree }

const isTree = (v: unknown): v is Tree => !!v && typeof v === 'object' && !Array.isArray(v)

// Pole (seznamy otázek apod.) se nespojují po položkách — překlad je vezme celé, i s jiným počtem.
function merge(base: Tree, over: Tree): Tree {
  const out: Tree = { ...base }
  for (const [k, v] of Object.entries(over)) {
    const b = out[k]
    out[k] = isTree(v) && isTree(b) ? merge(b, v) : v
  }
  return out
}

const LOADERS: Record<Exclude<Locale, 'cs'>, () => Promise<{ default: Tree }>> = {
  en: () => import('./messages/en.json'),
  de: () => import('./messages/de.json'),
  fr: () => import('./messages/fr.json'),
  es: () => import('./messages/es.json'),
  it: () => import('./messages/it.json'),
  pl: () => import('./messages/pl.json'),
  nl: () => import('./messages/nl.json'),
  pt: () => import('./messages/pt.json'),
  sk: () => import('./messages/sk.json'),
}

const cache = new Map<Locale, Messages>()

// Chybějící klíč v překladu spadne na angličtinu, a když chybí i tam, na češtinu (zdroj pravdy).
export async function loadMessages(locale: Locale): Promise<Messages> {
  const hit = cache.get(locale)
  if (hit) return hit
  let messages = cs as unknown as Tree
  if (locale !== 'cs') {
    const en = (await LOADERS.en()).default
    messages = merge(messages, en)
    if (locale !== 'en') messages = merge(messages, (await LOADERS[locale]()).default)
  }
  cache.set(locale, messages as unknown as Messages)
  return messages as unknown as Messages
}

// Jen vybrané části zpráv pro klientské komponenty — ať se do každé stránky neposílají překlady celé appky.
export function pick<M extends Record<string, unknown>, K extends keyof M>(messages: M, keys: readonly K[]): Pick<M, K> {
  const out = {} as Pick<M, K>
  for (const k of keys) if (k in messages) out[k] = messages[k]
  return out
}
