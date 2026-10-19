import { normalize } from './knowledge'
import { appLink } from './tasks'
import type { AssistantLocale, AssistantMessage, AssistantReply } from './types'

const phrases = [
  'ukaž mi klienty', 'ukaž mi moje klienty', 'ukaž moje uložené klienty', 'vypiš mi klienty', 'vypiš moje klienty', 'vypiš mi moje uložené klienty', 'zobraz mi klienty', 'zobraz moje klienty', 'moji klienti', 'moje klienty', 'chci vidět svoje klienty', 'chci vypsat svoje uložené klienty',
  'show my clients', 'show my customers', 'list my clients', 'list my saved customers', 'show me my clients', 'my customers', 'my clients',
  'zeige meine kunden', 'zeige mir meine kunden', 'liste meine kunden auf', 'meine kunden',
  'affiche mes clients', 'montre mes clients', 'mes clients', 'muestra mis clientes', 'lista mis clientes', 'mis clientes',
  'mostra i miei clienti', 'elenca i miei clienti', 'i miei clienti', 'pokaz moich klientow', 'wyswietl moich klientow', 'moi klienci',
  'toon mijn klanten', 'mijn klanten', 'mostra os meus clientes', 'lista os meus clientes', 'meus clientes',
  'ukáž mi klientov', 'vypíš mojich klientov', 'zobraz mojich klientov', 'moji klienti',
]
const more = ['další klienti', 'další klienty', 'zobraz další klienty', 'další', 'more customers', 'more clients', 'next clients', 'next page', 'weitere kunden', 'nächste seite', 'plus de clients', 'page suivante', 'más clientes', 'siguiente página', 'altri clienti', 'pagina successiva', 'kolejni klienci', 'następna strona', 'meer klanten', 'volgende pagina', 'mais clientes', 'próxima página', 'ďalší klienti', 'ďalšia strana']
const clean = (text: string) => normalize(text).replace(/\b(prosim|please|bitte|merci|por favor|per favore|prosze|alsjeblieft)\b/g, '').replace(/\s+/g, ' ').trim()
const requests = new Set(phrases.map(clean)), nextRequests = new Set(more.map(clean))
const headers: Record<AssistantLocale, string> = { cs: 'Tví klienti', en: 'Your customers', de: 'Deine Kunden', fr: 'Tes clients', es: 'Tus clientes', it: 'I tuoi clienti', pl: 'Twoi klienci', nl: 'Jouw klanten', pt: 'Os teus clientes', sk: 'Tvoji klienti' }
export function clientListRequest(question: string, messages: AssistantMessage[]): { offset: number } | null {
  if (requests.has(clean(question))) return { offset: 0 }
  if (!nextRequests.has(clean(question))) return null
  const previous = [...messages.slice(0, -1)].reverse().find(message => message.role === 'assistant')?.content ?? ''
  if (!Object.values(headers).some(header => previous.startsWith(`${header} (`))) return null
  const range = previous.match(/^.*?\((\d+)–(\d+) \/ (\d+)\)/)
  if (!range) return null
  const offset = Number(range[2]), count = Number(range[3])
  return offset < count && offset <= 10_000 ? { offset } : null
}
const cell = (value: unknown) => typeof value === 'string' ? value.replace(/[\r\n|]/g, ' ').replace(/[\\`*_{}[\]<>!]/g, '').slice(0, 220) : '—'

// This routine formats database results directly: the language model cannot invent a customer.
export function clientListReply(value: unknown, locale: AssistantLocale): AssistantReply {
  if (!value || typeof value !== 'object' || !('records' in value) || !Array.isArray(value.records)) throw new Error('Invalid account result')
  const result = value as { records: Record<string, unknown>[]; count?: number; offset?: number; next_offset?: number | null }
  const rows = result.records.slice(0, 25), offset = result.offset ?? 0
  const count = typeof result.count === 'number' ? result.count : rows.length
  const labels: Record<AssistantLocale, [string, string, string, string, string]> = {
    cs: ['Název', 'IČO', 'E-mail', 'V účtu zatím nemáš uložené klienty.', 'Pro další stránku napiš „další klienti“.'],
    en: ['Name', 'Company ID', 'Email', 'No customers are saved in your account yet.', 'For the next page, write “more customers”.'],
    de: ['Name', 'Firmennummer', 'E-Mail', 'In deinem Konto sind noch keine Kunden gespeichert.', 'Schreibe „weitere Kunden“ für die nächste Seite.'],
    fr: ['Nom', 'Identifiant', 'E-mail', 'Ton compte ne contient pas encore de clients.', 'Écris « plus de clients » pour la page suivante.'],
    es: ['Nombre', 'Identificador', 'Correo', 'Aún no tienes clientes guardados en tu cuenta.', 'Escribe « más clientes » para la siguiente página.'],
    it: ['Nome', 'Numero aziendale', 'E-mail', 'Non hai ancora clienti salvati nel tuo account.', 'Scrivi « altri clienti » per la pagina successiva.'],
    pl: ['Nazwa', 'Numer firmy', 'E-mail', 'Nie masz jeszcze zapisanych klientów na koncie.', 'Napisz „kolejni klienci”, aby zobaczyć następną stronę.'],
    nl: ['Naam', 'Bedrijfsnummer', 'E-mail', 'Je hebt nog geen opgeslagen klanten in je account.', 'Schrijf “meer klanten” voor de volgende pagina.'],
    pt: ['Nome', 'Número da empresa', 'E-mail', 'Ainda não tens clientes guardados na conta.', 'Escreve « mais clientes » para a próxima página.'],
    sk: ['Názov', 'IČO', 'E-mail', 'V účte zatiaľ nemáš uložených klientov.', 'Pre ďalšiu stránku napíš „ďalší klienti“.'],
  }
  const [, ico, email, empty, moreText] = labels[locale]
  const list = rows.map((row, index) => `${offset + index + 1}. ${cell(row.name)}\n${ico}: ${cell(row.ico)} · ${email}: ${cell(row.email)}`).join('\n\n')
  const answer = rows.length ? `${headers[locale]} (${offset + 1}–${offset + rows.length} / ${count})\n\n${list}${result.next_offset != null ? `\n\n${moreText}` : ''}` : empty
  return { answer, source: 'knowledge', citations: [], actions: [appLink(locale, 'clients')] }
}
