import type { AssistantLocale } from './types'
export const memoryCopy = (locale: AssistantLocale) => ({
  cs: { reset: 'Nový chat' }, en: { reset: 'New chat' }, de: { reset: 'Neuer Chat' }, fr: { reset: 'Nouveau chat' }, es: { reset: 'Nuevo chat' }, it: { reset: 'Nuova chat' }, pl: { reset: 'Nowy czat' }, nl: { reset: 'Nieuwe chat' }, pt: { reset: 'Nova conversa' }, sk: { reset: 'Nový chat' },
})[locale]
