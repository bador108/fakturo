import type { Locale } from '@/lib/countries'

export interface SavePromptCopy { title: string; text: string; save: string; close: string }

const copy: Record<Locale, SavePromptCopy> = {
  cs: { title: 'PDF je stažené. Ulož si fakturu do účtu', text: 'Příště ji nebudeš vyplňovat znovu a uvidíš ji v historii. Po registraci nebo přihlášení přeneseme vyplněné údaje, fakturu zkontroluješ a uložíš sám.', save: 'Uložit fakturu do účtu', close: 'Zavřít' },
  en: { title: 'PDF downloaded. Save the invoice to your account', text: 'You will not have to fill it in again and it stays in your history. After sign-up or sign-in your details are carried over; you review and save the invoice yourself.', save: 'Save invoice to my account', close: 'Close' },
  de: { title: 'PDF heruntergeladen. Rechnung im Konto speichern', text: 'So musst du sie nicht erneut ausfüllen und sie bleibt im Verlauf. Nach Registrierung oder Anmeldung werden die Angaben übernommen; du prüfst und speicherst die Rechnung selbst.', save: 'Rechnung im Konto speichern', close: 'Schließen' },
  fr: { title: 'PDF téléchargé. Enregistre la facture dans ton compte', text: 'Tu n’auras plus à la remplir et elle restera dans ton historique. Après inscription ou connexion, les données sont reprises ; tu vérifies et enregistres la facture toi-même.', save: 'Enregistrer la facture dans mon compte', close: 'Fermer' },
  es: { title: 'PDF descargado. Guarda la factura en tu cuenta', text: 'No tendrás que rellenarla de nuevo y quedará en tu historial. Tras registrarte o iniciar sesión se conservan los datos; tú revisas y guardas la factura.', save: 'Guardar factura en mi cuenta', close: 'Cerrar' },
  it: { title: 'PDF scaricato. Salva la fattura nel tuo account', text: 'Non dovrai compilarla di nuovo e resterà nello storico. Dopo registrazione o accesso i dati vengono mantenuti; controlli e salvi tu la fattura.', save: 'Salva la fattura nel mio account', close: 'Chiudi' },
  pl: { title: 'PDF pobrany. Zapisz fakturę na koncie', text: 'Nie będziesz musiał wypełniać jej ponownie i zostanie w historii. Po rejestracji lub logowaniu dane zostaną przeniesione; sam sprawdzisz i zapiszesz fakturę.', save: 'Zapisz fakturę na koncie', close: 'Zamknij' },
  nl: { title: 'PDF gedownload. Bewaar de factuur in je account', text: 'Je hoeft hem niet opnieuw in te vullen en hij blijft in je geschiedenis. Na registratie of aanmelding worden je gegevens overgenomen; je controleert en bewaart de factuur zelf.', save: 'Factuur in mijn account bewaren', close: 'Sluiten' },
  pt: { title: 'PDF transferido. Guarda a fatura na tua conta', text: 'Não terás de a preencher de novo e fica no teu histórico. Após registo ou início de sessão os dados são mantidos; tu revês e guardas a fatura.', save: 'Guardar fatura na minha conta', close: 'Fechar' },
  sk: { title: 'PDF je stiahnuté. Ulož si faktúru do účtu', text: 'Nabudúce ju nebudeš vypĺňať znova a uvidíš ju v histórii. Po registrácii alebo prihlásení prenesieme vyplnené údaje, faktúru skontroluješ a uložíš sám.', save: 'Uložiť faktúru do účtu', close: 'Zavrieť' },
}

export function savePromptCopy(locale: Locale): SavePromptCopy { return copy[locale] ?? copy.cs }
