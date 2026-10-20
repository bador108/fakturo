import { assistantCopy } from './copy'
import type { AssistantLocale } from './types'

// Keep suggestions separate from the server knowledge corpus and account data.
// Clicking a suggestion only fills the existing composer; it never executes a task.
const prompts: Record<AssistantLocale, [string, string, string, string, string, string, string, string]> = {
  cs: ['Vytvoř mi fakturu', 'Přidej výdaj', 'Kolik mám výdajů tento měsíc?', 'Připrav mi podklady k daním', 'Jak funguje odhad daní?', 'Jak přečtu účtenku z fotky?', 'Ukaž mi klienty', 'Ukaž nezaplacené faktury'],
  en: ['Create me an invoice', 'Add an expense', 'How much are my expenses this month?', 'Prepare my tax inputs', 'How does the tax estimate work?', 'How do I read a receipt from a photo?', 'Show my clients', 'Show unpaid invoices'],
  de: ['Erstelle mir eine Rechnung', 'Erfasse eine Ausgabe', 'Wie hoch sind meine Ausgaben diesen Monat?', 'Bereite meine Steuergrundlagen vor', 'Wie funktioniert die Steuerschätzung?', 'Wie lese ich einen Beleg aus einem Foto?', 'Zeige meine Kunden', 'Zeige unbezahlte Rechnungen'],
  fr: ['Crée-moi une facture', 'Ajoute une dépense', 'Quel est le total de mes dépenses ce mois-ci ?', 'Prépare mes données fiscales', 'Comment fonctionne l’estimation fiscale ?', 'Comment lire un reçu depuis une photo ?', 'Affiche mes clients', 'Affiche les factures impayées'],
  es: ['Crea una factura', 'Añade un gasto', '¿Cuánto suman mis gastos este mes?', 'Prepara mis datos fiscales', '¿Cómo funciona la estimación fiscal?', '¿Cómo leo un recibo desde una foto?', 'Muestra mis clientes', 'Muestra las facturas pendientes'],
  it: ['Crea una fattura', 'Aggiungi una spesa', 'A quanto ammontano le mie spese questo mese?', 'Prepara i miei dati fiscali', 'Come funziona la stima fiscale?', 'Come leggo una ricevuta da una foto?', 'Mostra i miei clienti', 'Mostra le fatture non pagate'],
  pl: ['Wystaw mi fakturę', 'Dodaj wydatek', 'Ile wynoszą moje wydatki w tym miesiącu?', 'Przygotuj moje dane podatkowe', 'Jak działa szacowanie podatku?', 'Jak odczytać paragon ze zdjęcia?', 'Pokaż moich klientów', 'Pokaż nieopłacone faktury'],
  nl: ['Maak een factuur', 'Voeg een uitgave toe', 'Hoe hoog zijn mijn uitgaven deze maand?', 'Bereid mijn belastinggegevens voor', 'Hoe werkt de belastingschatting?', 'Hoe lees ik een bon van een foto?', 'Toon mijn klanten', 'Toon onbetaalde facturen'],
  pt: ['Cria uma fatura', 'Adiciona uma despesa', 'Quanto somam as minhas despesas este mês?', 'Prepara os meus dados fiscais', 'Como funciona a estimativa de impostos?', 'Como leio um recibo a partir de uma foto?', 'Mostra os meus clientes', 'Mostra as faturas por pagar'],
  sk: ['Vytvor mi faktúru', 'Pridaj výdavok', 'Koľko mám výdavkov tento mesiac?', 'Priprav mi podklady k daniam', 'Ako funguje odhad daní?', 'Ako prečítam účtenku z fotky?', 'Ukáž mi klientov', 'Ukáž nezaplatené faktúry'],
}

export function assistantSuggestions(locale: AssistantLocale, inApp = false, page = ''): string[] {
  const copy = assistantCopy(locale)
  if (!inApp) return [copy.question, copy.pricingQuestion, copy.helpQuestion]
  const [invoice, expense, expenses, taxes, taxGuide, receipt, clients, unpaid] = prompts[locale]
  if (page === 'expenses') return [expense, expenses, receipt]
  if (page === 'dane') return [taxes, taxGuide, copy.helpQuestion]
  if (page === 'clients') return [clients, invoice, copy.helpQuestion]
  if (page === 'invoices') return [invoice, unpaid, copy.helpQuestion]
  return [invoice, expenses, copy.helpQuestion]
}
