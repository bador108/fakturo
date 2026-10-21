const copy: Record<string, [string,string,string,string,string,string]> = {
  cs: ['Ve frontě', 'Vyžaduje kontrolu doručení', 'Nepodařilo se připravit', 'Automatické opakování je zapnuté, kontrola probíhá každých 10 minut.', 'Automatické opakování není zapnuté. Správce musí dokončit nastavení.', 'Stav odesílání se nepodařilo načíst.'],
  sk: ['Vo fronte', 'Vyžaduje kontrolu doručenia', 'Nepodarilo sa pripraviť', 'Automatické opakovanie je zapnuté, kontrola prebieha každých 10 minút.', 'Automatické opakovanie nie je zapnuté. Správca musí dokončiť nastavenie.', 'Stav odosielania sa nepodarilo načítať.'],
  en: ['Queued', 'Delivery needs review', 'Preparation failed', 'Automatic retries are enabled; the queue is checked every 10 minutes.', 'Automatic retries are not enabled. An administrator must finish setup.', 'Unable to load delivery status.'],
  de: ['In Warteschlange', 'Zustellung prüfen', 'Vorbereitung fehlgeschlagen', 'Automatische Wiederholungen sind aktiv; die Warteschlange wird alle 10 Minuten geprüft.', 'Automatische Wiederholungen sind nicht aktiv. Die Einrichtung muss abgeschlossen werden.', 'Zustellstatus konnte nicht geladen werden.'],
  fr: ['En attente', 'Livraison à vérifier', 'Préparation échouée', 'Les tentatives automatiques sont activées ; vérification toutes les 10 minutes.', 'Les tentatives automatiques ne sont pas activées. Un administrateur doit terminer la configuration.', 'Impossible de charger le statut de livraison.'],
  es: ['En cola', 'Revisar la entrega', 'Error de preparación', 'Los reintentos automáticos están activos; la cola se revisa cada 10 minutos.', 'Los reintentos automáticos no están activos. Un administrador debe completar la configuración.', 'No se pudo cargar el estado de entrega.'],
  it: ['In coda', 'Consegna da verificare', 'Preparazione non riuscita', 'I tentativi automatici sono attivi; la coda viene controllata ogni 10 minuti.', 'I tentativi automatici non sono attivi. Un amministratore deve completare la configurazione.', 'Impossibile caricare lo stato di consegna.'],
  pl: ['W kolejce', 'Dostarczenie wymaga sprawdzenia', 'Przygotowanie nie powiodło się', 'Automatyczne próby są włączone; kolejka jest sprawdzana co 10 minut.', 'Automatyczne próby nie są włączone. Administrator musi dokończyć konfigurację.', 'Nie udało się wczytać stanu wysyłki.'],
  nl: ['In wachtrij', 'Bezorging controleren', 'Voorbereiding mislukt', 'Automatische pogingen zijn ingeschakeld; controle elke 10 minuten.', 'Automatische pogingen zijn niet ingeschakeld. Een beheerder moet de installatie afronden.', 'Bezorgstatus kon niet worden geladen.'],
  pt: ['Na fila', 'Verificar entrega', 'Falha na preparação', 'As tentativas automáticas estão ativas; a fila é verificada a cada 10 minutos.', 'As tentativas automáticas não estão ativas. Um administrador deve concluir a configuração.', 'Não foi possível carregar o estado da entrega.'],
}
const actionCopy: Record<string,[string,string]> = {
  cs: ['Odesláno: {reminders} upomínek a {invoices} faktur. K opakování: {failed}.','Výsledek odesílání se nepodařilo ověřit. Zkontroluj stav fronty.'],
  sk: ['Odoslané: {reminders} upomienok a {invoices} faktúr. Na opakovanie: {failed}.','Výsledok odosielania sa nepodarilo overiť. Skontroluj stav fronty.'],
  en: ['Sent: {reminders} reminders and {invoices} invoices. Awaiting retry: {failed}.','Unable to verify the delivery result. Check the queue status.'],
  de: ['Gesendet: {reminders} Erinnerungen und {invoices} Rechnungen. Zur Wiederholung: {failed}.','Das Versandergebnis konnte nicht bestätigt werden. Prüfe die Warteschlange.'],
  fr: ['Envoyés : {reminders} rappels et {invoices} factures. À réessayer : {failed}.','Impossible de vérifier le résultat de l’envoi. Vérifie la file d’attente.'],
  es: ['Enviados: {reminders} recordatorios y {invoices} facturas. Por reintentar: {failed}.','No se pudo verificar el resultado del envío. Revisa la cola.'],
  it: ['Inviati: {reminders} promemoria e {invoices} fatture. Da riprovare: {failed}.','Impossibile verificare il risultato dell’invio. Controlla la coda.'],
  pl: ['Wysłano: {reminders} przypomnień i {invoices} faktur. Do ponowienia: {failed}.','Nie udało się potwierdzić wyniku wysyłki. Sprawdź kolejkę.'],
  nl: ['Verzonden: {reminders} herinneringen en {invoices} facturen. Opnieuw proberen: {failed}.','Het verzendresultaat kon niet worden bevestigd. Controleer de wachtrij.'],
  pt: ['Enviados: {reminders} lembretes e {invoices} faturas. Para tentar novamente: {failed}.','Não foi possível confirmar o resultado do envio. Verifica a fila.'],
}
export function emailDeliveryCopy(locale: string) {
  const [pending,uncertain,failed,ready,missing,error] = copy[locale] ?? copy.en
  const [result,sendError] = actionCopy[locale] ?? actionCopy.en
  return {pending,uncertain,failed,ready,missing,error,result,sendError}
}
export function parseEmailDeliveryResult(value: unknown): {sent:number;invoiceSent:number;failed:number}|null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string,unknown>
  if (!['sent','invoiceSent','failed'].every(key => typeof raw[key] === 'number' && Number.isSafeInteger(raw[key]) && Number(raw[key]) >= 0)) return null
  return {sent:Number(raw.sent),invoiceSent:Number(raw.invoiceSent),failed:Number(raw.failed)}
}
