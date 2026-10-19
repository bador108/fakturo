import type { AssistantLocale, AssistantMessage, AssistantReply } from './types'
import { directKnowledgeAnswer, normalize } from './knowledge'
import { taskTitle } from './tasks'
import { progressQuestion } from './progress-copy'

const clean = (text: string) => normalize(text).replace(/ł/g, 'l')
const words = (text: string) => clean(text).split(' ')
interface Grammar { nouns: string; verbs: string; filler: string; special?: RegExp }
// A local intake is safe only when every word belongs to a bare creation request.
// Unknown words, including recipient names, prices and item descriptions, go to the model.
const grammars: Grammar[] = [
  { nouns: 'faktura fakturu faktury', verbs: 'vytvor vytvorit vytvoris vytvoril vytvorila vytvoreni vystav vystavit vystavis vystavil vystavila vystaveni udelej udelat udelas udelal udelala priprav pripravit pripravis pripravil pripravila pripravu potrebuju potrebuji potreboval potrebovala chci chtel chtela', filler: 'mi me mne pro prosim pekne te vas bys byste by bych mohu muzes muzete mohl mohla mohli abys laskave jednu novou dalsi jinou jsem uz prihlaseny prihlasena zaregistrovany zaregistrovana registrovany registrovana o rad rada pomoz pomuzes pomuzete pomohl pomohla' },
  { nouns: 'invoice', verbs: 'create make prepare draft generate issue need want', filler: 'a an me for please you can could would will may i we to just kindly one new another like d help', special: /\bi (?:would|d) like\b/ },
  { nouns: 'rechnung', verbs: 'erstelle erstellen erstellst erstellte ausstellen stelle stell stellen erzeugen erzeuge brauche benotige mochte will', filler: 'eine mir mich fur bitte du sie kannst konnen konntest konntet konnten wurdest wurden ich gern gerne mal doch neue andere' },
  { nouns: 'facture', verbs: 'cree creer creez crees creerais prepare preparer prepares preparerais etablis etablir etablissez genere generer fais faire besoin voudrais veux souhaite aimerais', filler: 'une moi me pour s il te vous plait stp svp peux pouvez pourrais pourriez tu je j ai de d bien merci nouvelle autre' },
  { nouns: 'factura', verbs: 'crea crear creas crees crearias crearme haz hacer haces hacerme hazme prepara preparar preparas prepararme emite emitir emites emitirme necesito quiero gustaria', filler: 'una me mi para por favor puedes puede podrias podria tu usted yo de nueva otra' },
  { nouns: 'fattura', verbs: 'crea creare crei crearmi prepara preparare prepari prepararmi emetti emettere emettermi fai fare farmi vorrei voglio desidero bisogno servirebbe', filler: 'una mi me per favore piacere puoi puo potresti potrebbe tu lei io ho di grazie nuova altra' },
  { nouns: 'fakture faktura faktury', verbs: 'utworz utworzyc utworzysz utworzylbys wystaw wystawic wystawisz wystawilbys przygotuj przygotowac przygotujesz zrob zrobic zrobisz potrzebuje chce chcialbym chcialabym', filler: 'mi mnie dla prosze czy mozesz moglbys moglabys moge uprzejmie jedna nowa kolejna inna' },
  { nouns: 'factuur', verbs: 'maak maken opstellen stel genereer genereren nodig wil wilde', filler: 'een mij me voor alsjeblieft alstublieft je jij u kun kan kunt zou kunnen willen ik heb graag nieuwe andere' },
  { nouns: 'fatura factura', verbs: 'cria criar crias crie criarme emite emitir emites emitirme prepara preparar preciso quero gostaria necessito', filler: 'uma me mim para por favor podes pode poderias poderia voce eu de nova outra' },
  { nouns: 'faktura fakturu faktury', verbs: 'vytvor vytvorit vytvoris vytvoril vytvorila vystav vystavit vystavis vystavil vystavila priprav pripravit pripravis pripravil pripravila sprav spravit spravis spravil potrebujem potreboval potrebovala chcem chcel chcela', filler: 'mi ma mna pre prosim ta vas by si ste som mozes mozete mohol mohla mohli jednu novu dalsiu inu prihlaseny prihlasena zaregistrovany zaregistrovana' },
].map(grammar => ({ ...grammar, nouns: clean(grammar.nouns), verbs: clean(grammar.verbs), filler: clean(grammar.filler) }))
const compiled = grammars.map(grammar => ({ ...grammar, nouns: new Set(words(grammar.nouns)), verbs: new Set(words(grammar.verbs)), allowed: new Set(words(`${grammar.nouns} ${grammar.verbs} ${grammar.filler}`)) }))
const expenseNouns = ['vydaj naklad', 'expense', 'ausgabe', 'depense', 'gasto', 'spesa', 'wydatek', 'uitgave', 'despesa', 'vydavok']
const expenseVerbs = ['pridej pridat pridas zaznamenej zaznamenat zapis zapsat zaeviduj uloz ulozit', 'add record log enter', 'hinzufugen erfassen trage ein', 'ajoute ajouter enregistre enregistrer', 'anade anadir registra registrar agrega agregar un', 'aggiungi aggiungere registra registrare inserisci', 'dodaj dodac zapisz zapisac', 'voeg toevoegen registreer registreren toe', 'adiciona adicionar regista registar registra registrar', 'pridaj pridat zaznamenaj zaznamenat zapis zapisat uloz ulozit']
const expenses = grammars.map((grammar, index) => ({ nouns: new Set(words(expenseNouns[index])), verbs: new Set(words(`${grammar.verbs} ${expenseVerbs[index]}`)), allowed: new Set(words(`${expenseNouns[index]} ${grammar.verbs} ${expenseVerbs[index]} ${grammar.filler}`)), special: grammar.special }))
const greetings = ['dobry den', 'dobry vecer', 'dobre rano', 'good morning', 'good afternoon', 'good evening', 'guten tag', 'guten morgen', 'buenos dias', 'buon giorno', 'dzien dobry', 'bom dia', 'boa tarde', 'boa noite', 'ahoj', 'cau', 'zdravim', 'nazdar', 'hello', 'hi', 'hey', 'hallo', 'bonjour', 'salut', 'hola', 'buongiorno', 'ciao', 'czesc', 'hej', 'hoi', 'goedemorgen', 'goedendag', 'ola'].map(clean)
function requestText(text: string): string {
  let value = clean(text)
  for (let attempt = 0; attempt < 3; attempt++) {
    const greeting = greetings.find(item => value === item || value.startsWith(`${item} `))
    if (!greeting) break
    value = value.slice(greeting.length).trim()
  }
  return value
}
const instructional = (text: string) => /^(jak|how|what|wie|was|comment|pourquoi|como|come|hoe|wat|ako|kde|where|wo|gdzie)\b/.test(text)
const negative = (text: string) => /\b(not|never|nicht|pas|non|nie|niet|nao|nechci|nechcem|nevystavuj|nevytvarej)\b/.test(text)
const notCreation = (text: string) => instructional(text) || negative(text)
function creationRequest(text: string, bare: boolean, expense = false): boolean {
  const value = requestText(text), tokens = value.split(' ')
  if (!value || value.length > 300 || notCreation(value) || (bare && /\d|@|[€$£]/.test(text))) return false
  return (expense ? expenses : compiled).some(grammar => tokens.some(token => grammar.nouns.has(token)) && (tokens.some(token => grammar.verbs.has(token)) || grammar.special?.test(value)) && (!bare || tokens.every(token => grammar.allowed.has(token))))
}
const freshRequest = (text: string) => /\b(novou|nova|dalsi|jinou|new|another|neue|andere|nouvelle|autre|nueva|otra|nuova|altra|nowa|kolejna|inna|nieuwe|outra|novu|dalsiu|inu)\b/.test(requestText(text))
const introductions = new Set(['jsem prihlaseny', 'jsem uz prihlaseny', 'jsem zaregistrovany', 'jsem registrovany', 'i am logged in', 'i m logged in', 'i am registered', 'ich bin angemeldet', 'ich bin registriert', 'je suis connecte', 'je suis inscrit', 'estoy registrado', 'he iniciado sesion', 'sono registrato', 'jestem zalogowany', 'jestem zarejestrowany', 'ik ben ingelogd', 'ik ben geregistreerd', 'estou registado', 'estou registrado', 'som prihlaseny', 'som zaregistrovany'].map(clean))
function activeInvoice(messages: AssistantMessage[], locale: AssistantLocale): boolean {
  let started = false, concrete = false
  for (const message of messages) {
    if (message.role === 'assistant') {
      const artifact = message.content.match(/Displayed invoice draft \((unconfirmed|completed after confirmation)\):/)
      const confirmation = message.content.match(/Displayed change \((unconfirmed|completed after confirmation)\): ([^\n]+)/)
      if (artifact) { started = artifact[1] === 'unconfirmed'; concrete = started }
      else if (confirmation?.[2] === taskTitle(locale, 'create_invoice_draft')) { started = confirmation[1] === 'unconfirmed'; concrete = started }
      else if (Object.values(questions).some(question => message.content.startsWith(question))) started = true
      continue
    }
    const text = requestText(message.content)
    if (!text || introductions.has(text)) continue
    if (creationRequest(message.content, true)) {
      if (freshRequest(message.content)) concrete = false
      started = true
      continue
    }
    // Earlier greetings and product questions do not make a new empty invoice concrete.
    if (instructional(text) || directKnowledgeAnswer(message.content, locale)) continue
    if (negative(text) && !/\b(dph|vat|tva|iva|mwst|btw)\b/.test(text)) continue
    const details = /^(pro|for|fur|pour|para|per|dla|voor|pre)\s+\S/.test(text) || /\b(czk|eur|usd|gbp|pln|kc|korun|dph|vat|tva|iva|mwst|btw)\b/.test(text)
    if (started || details || creationRequest(message.content, false)) { started = true; concrete = true }
  }
  return concrete
}
const questions = Object.fromEntries(['cs', 'en', 'de', 'fr', 'es', 'it', 'pl', 'nl', 'pt', 'sk'].map(locale => [locale, progressQuestion(locale as AssistantLocale, 'invoice_recipient')])) as Record<AssistantLocale, string>
export function invoiceIntake(question: string, locale: AssistantLocale, messages: AssistantMessage[]): AssistantReply | null {
  if (!creationRequest(question, true)) return null
  if (!freshRequest(question) && activeInvoice(messages.slice(0, -1), locale)) return null
  return { answer: questions[locale], source: 'knowledge', citations: [] }
}
export function expenseIntake(question: string, locale: AssistantLocale, messages: AssistantMessage[]): AssistantReply | null {
  if (!creationRequest(question, true, true)) return null
  let started = false, concrete = false
  for (const message of messages.slice(0, -1)) {
    if (message.role === 'assistant') {
      const confirmation = message.content.match(/Displayed change \((unconfirmed|completed after confirmation)\): ([^\n]+)/)
      if (confirmation?.[2] === taskTitle(locale, 'create_expense')) { started = confirmation[1] === 'unconfirmed'; concrete = started }
      else if (message.content === progressQuestion(locale, 'expense_vendor')) started = true
      continue
    }
    if (creationRequest(message.content, true, true)) { started = true; if (freshRequest(message.content)) concrete = false; continue }
    if (creationRequest(message.content, true)) { started = false; concrete = false; continue }
    const text = requestText(message.content)
    if (!text || introductions.has(text) || instructional(text) || directKnowledgeAnswer(message.content, locale)) continue
    if (started || creationRequest(message.content, false, true)) { started = true; concrete = true }
  }
  if (concrete && !freshRequest(question)) return null
  return { answer: progressQuestion(locale, 'expense_vendor'), source: 'knowledge', citations: [] }
}
