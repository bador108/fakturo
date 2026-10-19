import type { Locale } from '@/lib/countries'

interface GeneratorCopy {
  continue: string
  localDraft: string
  restored: string
  clear: string
  transferNote: string
  storageFailed: string
  sessionFailed: string
  transferred: string
  invalidTransfer: string
  planRestriction: string
}
const copy: Record<Locale, GeneratorCopy> = {
  cs: {
    continue: 'Pokračovat s fakturou v účtu',
    localDraft: 'Rozepsaná faktura se dočasně ukládá na 24 hodin jen v tomto prohlížeči. Na sdíleném zařízení ji po dokončení vymaž.',
    restored: 'Obnovili jsme tvoji rozepsanou fakturu z tohoto prohlížeče.', clear: 'Vymazat rozepsanou fakturu',
    transferNote: 'Po registraci nebo přihlášení přeneseme vyplněné údaje. Fakturu zkontroluješ a uložíš sám. Přenos platí 30 minut v tomto prohlížeči.',
    storageFailed: 'Prohlížeč nepovolil uložení rozepsané faktury. Údaje zůstávají ve formuláři; povol místní úložiště a zkus to znovu.',
    sessionFailed: 'Nepodařilo se ověřit účet. Tvoje údaje zůstávají ve formuláři. Zkus pokračovat za chvíli.',
    transferred: 'Faktura z generátoru je připravená. Zkontroluj údaje a číslo faktury a pak ji ulož jako návrh. Zatím nebyla uložená ani odeslaná.',
    invalidTransfer: 'Přenos faktury vypršel nebo patří jinému účtu. Vrať se do generátoru v původním prohlížeči a klikni znovu na pokračování do účtu.',
    planRestriction: 'Faktura z generátoru používá funkci mimo tvůj tarif. Údaje zůstaly zachované; uprav ji v generátoru nebo změň tarif a zkus přenos znovu.',
  },
  en: {
    continue: 'Continue with this invoice in my account', localDraft: 'Your draft stays in this browser for 24 hours. Clear it when finished on a shared device.',
    restored: 'Your invoice draft was restored from this browser.', clear: 'Clear invoice draft',
    transferNote: 'Your details follow you through sign-up or sign-in. Review and save the invoice yourself. The transfer lasts 30 minutes in this browser.',
    storageFailed: 'This browser could not store your draft. Your details remain in the form; allow local storage and try again.',
    sessionFailed: 'We could not verify your account. Your details remain in the form. Please try again shortly.',
    transferred: 'Your generator invoice is ready. Check the details and invoice number, then save it as a draft. It has not been saved or sent yet.',
    invalidTransfer: 'The transfer expired or belongs to another account. Return to the generator in the original browser and continue to your account again.',
    planRestriction: 'This invoice uses a feature outside your plan. Your details are preserved; edit it in the generator or change your plan and retry the transfer.',
  },
  de: {
    continue: 'Mit dieser Rechnung im Konto fortfahren', localDraft: 'Der Entwurf bleibt 24 Stunden in diesem Browser. Auf gemeinsam genutzten Geräten danach löschen.',
    restored: 'Dein Rechnungsentwurf wurde aus diesem Browser wiederhergestellt.', clear: 'Rechnungsentwurf löschen',
    transferNote: 'Die Angaben bleiben bei Registrierung und Anmeldung erhalten. Prüfe und speichere die Rechnung selbst. Die Übertragung gilt 30 Minuten in diesem Browser.',
    storageFailed: 'Der Browser konnte den Entwurf nicht speichern. Die Angaben bleiben im Formular. Erlaube lokalen Speicher und versuche es erneut.',
    sessionFailed: 'Das Konto konnte nicht bestätigt werden. Die Angaben bleiben im Formular. Bitte später erneut versuchen.',
    transferred: 'Deine Rechnung aus dem Generator ist bereit. Prüfe Angaben und Rechnungsnummer und speichere sie als Entwurf. Sie wurde noch nicht gespeichert oder versendet.',
    invalidTransfer: 'Die Übertragung ist abgelaufen oder gehört zu einem anderen Konto. Kehre im ursprünglichen Browser zum Generator zurück und starte sie erneut.',
    planRestriction: 'Diese Rechnung verwendet eine Funktion außerhalb deines Tarifs. Die Angaben bleiben erhalten. Passe sie im Generator an oder ändere den Tarif und versuche es erneut.',
  },
  fr: {
    continue: 'Continuer avec cette facture dans mon compte', localDraft: 'Le brouillon reste 24 heures dans ce navigateur. Efface-le après utilisation sur un appareil partagé.',
    restored: 'Ton brouillon de facture a été restauré depuis ce navigateur.', clear: 'Effacer le brouillon',
    transferNote: 'Les données sont conservées après inscription ou connexion. Vérifie et enregistre la facture. Le transfert reste valable 30 minutes dans ce navigateur.',
    storageFailed: 'Le navigateur ne peut pas conserver le brouillon. Les données restent dans le formulaire. Autorise le stockage local et réessaie.',
    sessionFailed: 'Impossible de vérifier ton compte. Les données restent dans le formulaire. Réessaie dans un instant.',
    transferred: 'Ta facture du générateur est prête. Vérifie les données et le numéro, puis enregistre-la comme brouillon. Elle n’a pas encore été enregistrée ni envoyée.',
    invalidTransfer: 'Le transfert a expiré ou appartient à un autre compte. Reviens au générateur dans le navigateur d’origine et recommence.',
    planRestriction: 'Cette facture utilise une fonction hors de ton forfait. Les données sont conservées. Modifie-la dans le générateur ou change de forfait puis réessaie.',
  },
  es: {
    continue: 'Continuar con esta factura en mi cuenta', localDraft: 'El borrador permanece 24 horas en este navegador. Bórralo al terminar en un dispositivo compartido.',
    restored: 'Se ha recuperado tu borrador de factura de este navegador.', clear: 'Borrar borrador de factura',
    transferNote: 'Los datos se conservan al registrarte o iniciar sesión. Revisa y guarda la factura. La transferencia dura 30 minutos en este navegador.',
    storageFailed: 'El navegador no pudo guardar el borrador. Los datos siguen en el formulario. Permite el almacenamiento local e inténtalo de nuevo.',
    sessionFailed: 'No se pudo verificar tu cuenta. Los datos siguen en el formulario. Inténtalo de nuevo en un momento.',
    transferred: 'Tu factura del generador está lista. Revisa los datos y el número y guárdala como borrador. Todavía no se ha guardado ni enviado.',
    invalidTransfer: 'La transferencia ha caducado o pertenece a otra cuenta. Vuelve al generador en el navegador original y continúa de nuevo.',
    planRestriction: 'Esta factura usa una función fuera de tu plan. Los datos se conservan. Edítala en el generador o cambia de plan y repite la transferencia.',
  },
  it: {
    continue: 'Continua con questa fattura nel mio account', localDraft: 'La bozza resta 24 ore in questo browser. Eliminala dopo l’uso su un dispositivo condiviso.',
    restored: 'La bozza della fattura è stata ripristinata da questo browser.', clear: 'Elimina bozza fattura',
    transferNote: 'I dati vengono mantenuti dopo registrazione o accesso. Controlla e salva la fattura. Il trasferimento dura 30 minuti in questo browser.',
    storageFailed: 'Il browser non può salvare la bozza. I dati restano nel modulo. Consenti l’archiviazione locale e riprova.',
    sessionFailed: 'Impossibile verificare l’account. I dati restano nel modulo. Riprova tra poco.',
    transferred: 'La fattura del generatore è pronta. Controlla dati e numero e salvala come bozza. Non è ancora stata salvata né inviata.',
    invalidTransfer: 'Il trasferimento è scaduto o appartiene a un altro account. Torna al generatore nel browser originale e riprova.',
    planRestriction: 'Questa fattura usa una funzione non inclusa nel piano. I dati restano disponibili. Modificala nel generatore o cambia piano e riprova.',
  },
  pl: {
    continue: 'Kontynuuj z tą fakturą na moim koncie', localDraft: 'Szkic pozostaje w tej przeglądarce przez 24 godziny. Usuń go po pracy na wspólnym urządzeniu.',
    restored: 'Przywróciliśmy szkic faktury z tej przeglądarki.', clear: 'Usuń szkic faktury',
    transferNote: 'Dane zostaną zachowane po rejestracji lub logowaniu. Sprawdź i zapisz fakturę. Transfer jest ważny przez 30 minut w tej przeglądarce.',
    storageFailed: 'Przeglądarka nie mogła zapisać szkicu. Dane pozostały w formularzu. Zezwól na lokalną pamięć i spróbuj ponownie.',
    sessionFailed: 'Nie udało się zweryfikować konta. Dane pozostały w formularzu. Spróbuj ponownie za chwilę.',
    transferred: 'Faktura z generatora jest gotowa. Sprawdź dane i numer, a następnie zapisz ją jako szkic. Nie została jeszcze zapisana ani wysłana.',
    invalidTransfer: 'Transfer wygasł lub należy do innego konta. Wróć do generatora w pierwotnej przeglądarce i spróbuj ponownie.',
    planRestriction: 'Ta faktura używa funkcji spoza twojego planu. Dane zachowano. Zmień ją w generatorze lub zmień plan i spróbuj ponownie.',
  },
  nl: {
    continue: 'Verder met deze factuur in mijn account', localDraft: 'Je concept blijft 24 uur in deze browser. Wis het na gebruik op een gedeeld apparaat.',
    restored: 'Je factuurconcept is hersteld vanuit deze browser.', clear: 'Factuurconcept wissen',
    transferNote: 'Je gegevens blijven behouden na registratie of aanmelding. Controleer en bewaar de factuur zelf. De overdracht is 30 minuten geldig in deze browser.',
    storageFailed: 'De browser kon je concept niet bewaren. De gegevens blijven in het formulier. Sta lokale opslag toe en probeer opnieuw.',
    sessionFailed: 'Je account kon niet worden geverifieerd. De gegevens blijven in het formulier. Probeer het zo opnieuw.',
    transferred: 'Je factuur uit de generator staat klaar. Controleer de gegevens en het nummer en bewaar als concept. Er is nog niets opgeslagen of verstuurd.',
    invalidTransfer: 'De overdracht is verlopen of hoort bij een ander account. Ga in de oorspronkelijke browser terug naar de generator en probeer opnieuw.',
    planRestriction: 'Deze factuur gebruikt een functie buiten je abonnement. Je gegevens blijven bewaard. Pas de factuur aan in de generator of wijzig je abonnement en probeer opnieuw.',
  },
  pt: {
    continue: 'Continuar com esta fatura na minha conta', localDraft: 'O rascunho fica neste navegador durante 24 horas. Apaga-o ao terminar num dispositivo partilhado.',
    restored: 'O rascunho da fatura foi recuperado deste navegador.', clear: 'Apagar rascunho da fatura',
    transferNote: 'Os dados são mantidos após registo ou início de sessão. Revê e guarda a fatura. A transferência é válida por 30 minutos neste navegador.',
    storageFailed: 'O navegador não conseguiu guardar o rascunho. Os dados continuam no formulário. Permite o armazenamento local e tenta novamente.',
    sessionFailed: 'Não foi possível verificar a conta. Os dados continuam no formulário. Tenta novamente dentro de instantes.',
    transferred: 'A fatura do gerador está pronta. Verifica os dados e o número e guarda-a como rascunho. Ainda não foi guardada nem enviada.',
    invalidTransfer: 'A transferência expirou ou pertence a outra conta. Volta ao gerador no navegador original e tenta novamente.',
    planRestriction: 'Esta fatura usa uma função fora do teu plano. Os dados foram mantidos. Edita-a no gerador ou muda de plano e tenta novamente.',
  },
  sk: {
    continue: 'Pokračovať s faktúrou v účte', localDraft: 'Rozpísaná faktúra sa dočasne uchováva na 24 hodín len v tomto prehliadači. Na zdieľanom zariadení ju po dokončení vymaž.',
    restored: 'Obnovili sme tvoju rozpísanú faktúru z tohto prehliadača.', clear: 'Vymazať rozpísanú faktúru',
    transferNote: 'Po registrácii alebo prihlásení prenesieme vyplnené údaje. Faktúru skontroluješ a uložíš sám. Prenos platí 30 minút v tomto prehliadači.',
    storageFailed: 'Prehliadač nepovolil uloženie rozpísanej faktúry. Údaje zostávajú vo formulári. Povoľ miestne úložisko a skús to znova.',
    sessionFailed: 'Nepodarilo sa overiť účet. Údaje zostávajú vo formulári. Skús pokračovať o chvíľu.',
    transferred: 'Faktúra z generátora je pripravená. Skontroluj údaje a číslo faktúry a ulož ju ako návrh. Zatiaľ nebola uložená ani odoslaná.',
    invalidTransfer: 'Prenos faktúry vypršal alebo patrí inému účtu. Vráť sa do generátora v pôvodnom prehliadači a pokračuj do účtu znova.',
    planRestriction: 'Faktúra používa funkciu mimo tvojho tarifu. Údaje zostali zachované. Uprav ju v generátore alebo zmeň tarif a skús prenos znova.',
  },
}
export function generatorCopy(locale: Locale): GeneratorCopy { return copy[locale] ?? copy.cs }
