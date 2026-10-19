import type { AssistantLocale } from './types'

const ui: Record<AssistantLocale, [string, string, string, string, string, string]> = {
 cs: ['Potvrdit změnu', 'Zrušit', 'Změna byla provedena.', 'Výsledek změny se nepodařilo potvrdit. Před opakováním zkontroluj stav v aplikaci.', 'Tento návrh už byl použitý nebo vypršel. Požádej o nový.', 'Před potvrzením zkontroluj všechny údaje.'],
 en: ['Confirm change', 'Cancel', 'The change was completed.', 'The result could not be confirmed. Check the status in the app before trying again.', 'This proposal was already used or expired. Request a new one.', 'Check all details before confirming.'],
 de: ['Änderung bestätigen', 'Abbrechen', 'Die Änderung wurde durchgeführt.', 'Das Ergebnis konnte nicht bestätigt werden. Prüfe den Status in der App vor einem erneuten Versuch.', 'Dieser Vorschlag wurde bereits verwendet oder ist abgelaufen. Fordere einen neuen an.', 'Prüfe alle Angaben vor der Bestätigung.'],
 fr: ['Confirmer la modification', 'Annuler', 'La modification a été effectuée.', 'Le résultat n’a pas pu être confirmé. Vérifie l’état dans l’application avant de réessayer.', 'Cette proposition a déjà été utilisée ou a expiré. Demande une nouvelle proposition.', 'Vérifie toutes les données avant de confirmer.'],
 es: ['Confirmar cambio', 'Cancelar', 'El cambio se ha realizado.', 'No se pudo confirmar el resultado. Revisa el estado en la aplicación antes de reintentarlo.', 'Esta propuesta ya se usó o caducó. Solicita una nueva.', 'Revisa todos los datos antes de confirmar.'],
 it: ['Conferma modifica', 'Annulla', 'La modifica è stata eseguita.', 'Impossibile confermare il risultato. Controlla lo stato nell’app prima di riprovare.', 'Questa proposta è già stata utilizzata o è scaduta. Richiedine una nuova.', 'Controlla tutti i dati prima di confermare.'],
 pl: ['Potwierdź zmianę', 'Anuluj', 'Zmiana została wykonana.', 'Nie udało się potwierdzić wyniku. Sprawdź stan w aplikacji przed ponowną próbą.', 'Ta propozycja została już użyta lub wygasła. Poproś o nową.', 'Sprawdź wszystkie dane przed potwierdzeniem.'],
 nl: ['Wijziging bevestigen', 'Annuleren', 'De wijziging is uitgevoerd.', 'Het resultaat kon niet worden bevestigd. Controleer de status in de app voordat je het opnieuw probeert.', 'Dit voorstel is al gebruikt of verlopen. Vraag een nieuw voorstel aan.', 'Controleer alle gegevens voordat je bevestigt.'],
 pt: ['Confirmar alteração', 'Cancelar', 'A alteração foi efetuada.', 'Não foi possível confirmar o resultado. Verifica o estado na aplicação antes de tentar novamente.', 'Esta proposta já foi utilizada ou expirou. Pede uma nova.', 'Verifica todos os dados antes de confirmar.'],
 sk: ['Potvrdiť zmenu', 'Zrušiť', 'Zmena bola vykonaná.', 'Výsledok zmeny sa nepodarilo potvrdiť. Pred opakovaním skontroluj stav v aplikácii.', 'Tento návrh už bol použitý alebo vypršal. Požiadaj o nový.', 'Pred potvrdením skontroluj všetky údaje.'],
}
export function taskCopy(locale: AssistantLocale) {
  const [confirm, cancel, done, failed, expired, review] = ui[locale]
  const cancelled = { cs: 'Zrušeno', en: 'Cancelled', de: 'Abgebrochen', fr: 'Annulé', es: 'Cancelado', it: 'Annullato', pl: 'Anulowano', nl: 'Geannuleerd', pt: 'Cancelado', sk: 'Zrušené' }[locale]
  return { confirm, cancel, done, failed, expired, review, cancelled }
}
