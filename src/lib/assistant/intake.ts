import type { AssistantLocale, AssistantMessage, AssistantReply } from './types'
import { normalize } from './knowledge'

const starts = [
  'vytvor mi fakturu', 'vytvor fakturu', 'vystav mi fakturu', 'vystav fakturu', 'udelej mi fakturu', 'udelej fakturu', 'chci vytvorit fakturu', 'priprav mi fakturu', 'potrebuju fakturu', 'potrebuji fakturu', 'jsem zaregistrovany chci abys mi vytvoril fakturu', 'jsem prihlaseny chci abys mi vytvoril fakturu',
  'create an invoice', 'create me an invoice', 'make me an invoice', 'prepare an invoice', 'erstelle eine rechnung', 'erstelle mir eine rechnung', 'cree une facture', 'cree moi une facture', 'crea una factura', 'hazme una factura', 'crea una fattura', 'utworz fakture', 'wystaw mi fakture', 'maak een factuur', 'maak een factuur voor mij', 'cria uma fatura', 'vytvor mi fakturu', 'vystav mi fakturu',
]
const clean = (text: string) => normalize(text).replace(/\b(prosim|please|bitte|merci|por favor|per favore|prosze|alsjeblieft)\b/g, '').replace(/\s+/g, ' ').trim()
const bare = new Set(starts.map(clean))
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
  if (!bare.has(clean(question))) return null
  // Never restart an invoice for which the conversation already contains concrete details.
  const previous = messages.slice(0, -1).filter(message => message.role === 'user')
  if (previous.some(message => !bare.has(clean(message.content)) && !/^(ahoj|hello|hi|dobry den|jsem (uz )?(prihlaseny|zaregistrovany|registrovany))$/.test(clean(message.content)))) return null
  return { answer: questions[locale], source: 'knowledge', citations: [] }
}
