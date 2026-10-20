import data from './knowledge.json'
import type { AssistantLocale, Citation, InvoiceDraft } from './types'

export const APP_AREAS = ['invoices', 'clients', 'expenses', 'expense_summary', 'tax_inputs', 'summary', 'profile', 'recurring', 'templates', 'notifications'] as const
export type AppArea = typeof APP_AREAS[number]
export const APP_PAGES = ['dashboard', 'invoices', 'new_invoice', 'clients', 'expenses', 'finance', 'taxes', 'recurring', 'settings', 'templates', 'sender_profiles', 'reminders', 'import', 'messages', 'billing'] as const
export type AppPage = typeof APP_PAGES[number]
export const TASK_OPERATIONS = ['create_client', 'update_client', 'delete_client', 'create_expense', 'update_expense', 'delete_expense', 'mark_invoice_paid', 'mark_invoice_unpaid', 'copy_invoice', 'delete_invoice', 'send_invoice', 'pause_recurring', 'resume_recurring', 'delete_recurring', 'create_template', 'delete_template', 'set_reminders', 'create_invoice_draft', 'update_invoice'] as const
export type TaskOperation = typeof TASK_OPERATIONS[number]
export interface AppTask { operation: TaskOperation; id?: string; payload: Record<string, string | number | boolean | number[] | InvoiceDraft['items']> }
export interface TaskConfirmation { token: string; title: string; lines: string[] }
export const validRecordId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

const routes: Record<AppPage, string> = { dashboard: '/dashboard', invoices: '/invoices', new_invoice: '/invoices/new', clients: '/clients', expenses: '/expenses', finance: '/finance', taxes: '/dane', recurring: '/recurring', settings: '/settings', templates: '/settings#sablony', sender_profiles: '/settings#dodavatel', reminders: '/settings#upominky', import: '/import', messages: '/zpravy', billing: '/settings#predplatne' }
export function appLink(locale: AssistantLocale, page: AppPage, id?: string): Citation {
  const messages = data.locales[locale]
  const finance = { cs: 'Finance', en: 'Finances', de: 'Finanzen', fr: 'Finances', es: 'Finanzas', it: 'Finanze', pl: 'Finanse', nl: 'Financiën', pt: 'Finanças', sk: 'Financie' }[locale]
  const labels: Record<AppPage, string> = { dashboard: messages.sidebar.dashboard, invoices: messages.sidebar.invoices, new_invoice: messages.sidebar.newInvoice, clients: messages.sidebar.clients, expenses: messages.expenses.title, finance, taxes: messages.sidebar.taxes, recurring: messages.sidebar.recurring, settings: messages.sidebar.settings, templates: messages.settingsPage.navTemplates, sender_profiles: messages.settingsPage.navProfiles, reminders: messages.settingsPage.navReminders, import: messages.importPage.title, messages: messages.sidebar.messages, billing: messages.settingsPage.navSubscription }
  const route = page === 'invoices' && validRecordId(id) ? `/invoices/${id}` : routes[page]
  return { title: labels[page] || page.replace(/_/g, ' '), url: `https://fakturo.online${locale === 'cs' ? '' : `/${locale}`}${route}` }
}

export { taskCopy } from './task-copy'

const operationLabels: Record<AssistantLocale, string[]> = {
 cs: ['Přidat klienta', 'Upravit klienta', 'Smazat klienta', 'Přidat výdaj', 'Upravit výdaj', 'Smazat výdaj', 'Označit fakturu jako zaplacenou', 'Označit fakturu jako nezaplacenou', 'Zkopírovat fakturu do nového konceptu', 'Smazat koncept faktury', 'Odeslat fakturu e-mailem', 'Pozastavit pravidelnou fakturaci', 'Obnovit pravidelnou fakturaci', 'Smazat pravidelnou fakturaci', 'Přidat šablonu položky', 'Smazat šablonu položky', 'Nastavit upomínky'],
 en: ['Add customer', 'Edit customer', 'Delete customer', 'Add expense', 'Edit expense', 'Delete expense', 'Mark invoice as paid', 'Mark invoice as unpaid', 'Copy invoice to a new draft', 'Delete invoice draft', 'Email invoice', 'Pause recurring invoicing', 'Resume recurring invoicing', 'Delete recurring invoicing', 'Add item template', 'Delete item template', 'Configure reminders'],
 de: ['Kunden hinzufügen', 'Kunden bearbeiten', 'Kunden löschen', 'Ausgabe hinzufügen', 'Ausgabe bearbeiten', 'Ausgabe löschen', 'Rechnung als bezahlt markieren', 'Rechnung als unbezahlt markieren', 'Rechnung als neuen Entwurf kopieren', 'Rechnungsentwurf löschen', 'Rechnung per E-Mail senden', 'Wiederkehrende Rechnung pausieren', 'Wiederkehrende Rechnung fortsetzen', 'Wiederkehrende Rechnung löschen', 'Positionsvorlage hinzufügen', 'Positionsvorlage löschen', 'Mahnungen einstellen'],
 fr: ['Ajouter un client', 'Modifier le client', 'Supprimer le client', 'Ajouter une dépense', 'Modifier la dépense', 'Supprimer la dépense', 'Marquer la facture payée', 'Marquer la facture impayée', 'Copier la facture en brouillon', 'Supprimer le brouillon', 'Envoyer la facture par e-mail', 'Suspendre la facturation récurrente', 'Reprendre la facturation récurrente', 'Supprimer la facturation récurrente', 'Ajouter un modèle de ligne', 'Supprimer le modèle de ligne', 'Configurer les rappels'],
 es: ['Añadir cliente', 'Editar cliente', 'Eliminar cliente', 'Añadir gasto', 'Editar gasto', 'Eliminar gasto', 'Marcar factura pagada', 'Marcar factura pendiente', 'Copiar factura a un borrador', 'Eliminar borrador', 'Enviar factura por correo', 'Pausar facturación recurrente', 'Reanudar facturación recurrente', 'Eliminar facturación recurrente', 'Añadir plantilla de concepto', 'Eliminar plantilla de concepto', 'Configurar recordatorios'],
 it: ['Aggiungi cliente', 'Modifica cliente', 'Elimina cliente', 'Aggiungi spesa', 'Modifica spesa', 'Elimina spesa', 'Segna fattura pagata', 'Segna fattura non pagata', 'Copia fattura in una bozza', 'Elimina bozza', 'Invia fattura via e-mail', 'Sospendi fatturazione ricorrente', 'Riprendi fatturazione ricorrente', 'Elimina fatturazione ricorrente', 'Aggiungi modello di voce', 'Elimina modello di voce', 'Configura solleciti'],
 pl: ['Dodaj klienta', 'Edytuj klienta', 'Usuń klienta', 'Dodaj wydatek', 'Edytuj wydatek', 'Usuń wydatek', 'Oznacz fakturę jako opłaconą', 'Oznacz fakturę jako nieopłaconą', 'Skopiuj fakturę do projektu', 'Usuń projekt faktury', 'Wyślij fakturę e-mailem', 'Wstrzymaj fakturowanie cykliczne', 'Wznów fakturowanie cykliczne', 'Usuń fakturowanie cykliczne', 'Dodaj szablon pozycji', 'Usuń szablon pozycji', 'Ustaw przypomnienia'],
 nl: ['Klant toevoegen', 'Klant bewerken', 'Klant verwijderen', 'Uitgave toevoegen', 'Uitgave bewerken', 'Uitgave verwijderen', 'Factuur als betaald markeren', 'Factuur als onbetaald markeren', 'Factuur naar nieuw concept kopiëren', 'Conceptfactuur verwijderen', 'Factuur e-mailen', 'Terugkerende facturatie pauzeren', 'Terugkerende facturatie hervatten', 'Terugkerende facturatie verwijderen', 'Artikelsjabloon toevoegen', 'Artikelsjabloon verwijderen', 'Herinneringen instellen'],
 pt: ['Adicionar cliente', 'Editar cliente', 'Eliminar cliente', 'Adicionar despesa', 'Editar despesa', 'Eliminar despesa', 'Marcar fatura paga', 'Marcar fatura por pagar', 'Copiar fatura para rascunho', 'Eliminar rascunho', 'Enviar fatura por e-mail', 'Pausar faturação recorrente', 'Retomar faturação recorrente', 'Eliminar faturação recorrente', 'Adicionar modelo de item', 'Eliminar modelo de item', 'Configurar lembretes'],
 sk: ['Pridať klienta', 'Upraviť klienta', 'Zmazať klienta', 'Pridať výdavok', 'Upraviť výdavok', 'Zmazať výdavok', 'Označiť faktúru ako zaplatenú', 'Označiť faktúru ako nezaplatenú', 'Skopírovať faktúru do nového konceptu', 'Zmazať koncept faktúry', 'Odoslať faktúru e-mailom', 'Pozastaviť pravidelnú fakturáciu', 'Obnoviť pravidelnú fakturáciu', 'Zmazať pravidelnú fakturáciu', 'Pridať šablónu položky', 'Zmazať šablónu položky', 'Nastaviť upomienky'],
}
export const taskTitle = (locale: AssistantLocale, operation: TaskOperation) => operation === 'create_invoice_draft' ? `${data.locales[locale].common.save} — ${data.locales[locale].common.status.draft}` : operation === 'update_invoice' ? data.locales[locale].invoiceForm.titleEdit : operationLabels[locale][TASK_OPERATIONS.indexOf(operation)]

export function taskPayloadLines(locale: AssistantLocale, payload: AppTask['payload']): string[] {
  const m = data.locales[locale], f = m.invoiceForm, e = m.expenses
  const truth = { cs: ['Ano','Ne'], en: ['Yes','No'], de: ['Ja','Nein'], fr: ['Oui','Non'], es: ['Sí','No'], it: ['Sì','No'], pl: ['Tak','Nie'], nl: ['Ja','Nee'], pt: ['Sim','Não'], sk: ['Áno','Nie'] }[locale]
  const labels: Record<string, string> = { name: f.name, address: f.address, city: f.city, zip: f.zip, country: f.country, ico: f.companyId, dic: f.vatId, email: f.clientEmail, phone: f.phone, notes: f.notes, vendor: e.vendor, description: e.description, amount: e.amount, currency: e.currency, category: e.category, date: e.date, vat_claimable: e.vatClaimable, unit: m.itemTemplates.unit, unit_price: m.itemTemplates.price, client_name: f.customer, client_address: f.address, client_city: f.city, client_zip: f.zip, client_ico: f.companyId, client_dic: f.vatId, client_email: f.clientEmail, client_country: f.country, vat_payer: f.vatPayer, due_date: f.dueDate, issue_date: f.issueDate, reminder_days: m.settings.remindersWhen, reminder_tone: m.settingsPage.navReminders }
  return Object.entries(payload).flatMap(([key, value]) => {
    if (key === 'client_id') return []
    if (key === 'items' && Array.isArray(value)) return (value as InvoiceDraft['items']).map(item => `${item.description} · ${item.quantity} ${item.unit} × ${new Intl.NumberFormat(locale).format(item.unit_price)} ${payload.currency ?? ''} · ${item.vat_rate ?? '?'} %`)
    if (key === 'reminder_tone' && ['pratelsky','vecny','formalni'].includes(String(value))) return [`${labels[key]}: ${m.reminders.tones[value as 'pratelsky' | 'vecny' | 'formalni'].label}`]
    if (key === 'reminder_days' && Array.isArray(value)) return [`${labels[key]}: ${(value as number[]).map(day => (day > 0 ? m.reminders.beforeDue : m.reminders.afterDue).replace('{days}', `${Math.abs(day)}`)).join(', ')}`]
    const rendered = typeof value === 'boolean' ? truth[value ? 0 : 1] : Array.isArray(value) ? value.join(', ') : value
    return [`${labels[key] || key}: ${rendered}`]
  })
}
