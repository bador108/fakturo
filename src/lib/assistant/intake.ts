import type { AssistantLocale, AssistantMessage, AssistantReply } from './types'
import { directKnowledgeAnswer, normalize } from './knowledge'
import { taskTitle } from './tasks'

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
function creationRequest(text: string, bare: boolean): boolean {
  const value = requestText(text), tokens = value.split(' ')
  if (!value || value.length > 300 || notCreation(value) || (bare && /\d|@|[€$£]/.test(text))) return false
  return compiled.some(grammar => tokens.some(token => grammar.nouns.has(token)) && (tokens.some(token => grammar.verbs.has(token)) || grammar.special?.test(value)) && (!bare || tokens.every(token => grammar.allowed.has(token))))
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
const questions: Record<AssistantLocale, string> = {
 cs: 'Jasně, připravím ti návrh faktury. Komu fakturuješ, za co a za jakou částku? Přidej prosím měnu; údaje klienta můžeme dohledat podle názvu nebo IČO.',
 en: 'Sure, I’ll prepare an invoice draft. Who is it for, what are you billing, and what is the amount and currency? We can look up the customer by name or company ID.',
 de: 'Klar, ich bereite einen Rechnungsentwurf vor. Für wen ist die Rechnung, wofür und über welchen Betrag in welcher Währung? Den Kunden können wir über Namen oder Firmennummer suchen.',
 fr: 'Bien sûr, je vais préparer un brouillon de facture. Pour quel client, quelle prestation, quel montant et quelle devise ? Nous pouvons rechercher le client par nom ou identifiant d’entreprise.',
 es: 'Claro, prepararé un borrador de factura. ¿Para qué cliente, por qué concepto y con qué importe y moneda? Podemos buscar al cliente por nombre o identificador de empresa.',
 it: 'Certo, preparo una bozza di fattura. Per quale cliente, per quale servizio e con quale importo e valuta? Possiamo cercare il cliente per nome o identificativo aziendale.',
 pl: 'Jasne, przygotuję projekt faktury. Dla kogo, za co i na jaką kwotę oraz w jakiej walucie? Klienta możemy znaleźć po nazwie lub numerze firmy.',
 nl: 'Zeker, ik bereid een conceptfactuur voor. Voor wie is de factuur, waarvoor en voor welk bedrag en in welke valuta? We kunnen de klant zoeken op naam of bedrijfsnummer.',
 pt: 'Claro, vou preparar um rascunho de fatura. Para que cliente, por que serviço e com que valor e moeda? Podemos procurar o cliente pelo nome ou identificador da empresa.',
 sk: 'Jasné, pripravím ti návrh faktúry. Komu fakturuješ, za čo a za akú sumu? Pridaj prosím menu; údaje klienta môžeme vyhľadať podľa názvu alebo IČO.',
}
export function invoiceIntake(question: string, locale: AssistantLocale, messages: AssistantMessage[]): AssistantReply | null {
  if (!creationRequest(question, true)) return null
  if (!freshRequest(question) && activeInvoice(messages.slice(0, -1), locale)) return null
  return { answer: questions[locale], source: 'knowledge', citations: [] }
}
