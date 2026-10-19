export type FormDraftCopy = {
  saved: string
  restored: string
  discard: string
  receipt: string
  unavailable: string
  verifying: string
  accountChanged: string
  conflict: string
}

const copy: Record<string, FormDraftCopy> = {
  cs: {
    saved: 'Rozepsané údaje jsou uložené jen v tomto prohlížeči na 24 hodin.',
    restored: 'Obnovili jsme tvoje neuložené změny.',
    discard: 'Zahodit rozepsané údaje',
    receipt: 'Po zavření aplikace je potřeba fotku nebo soubor dokladu znovu vybrat.',
    unavailable: 'Prohlížeč nemůže uložit rozepsané údaje. Nech tuto stránku otevřenou.',
    verifying: 'Ověřujeme účet…',
    accountChanged: 'Účet se změnil. Pro pokračování tuto stránku znovu otevři.',
    conflict: 'Rozepsané změny byly starší než uložený záznam, proto jsme je neobnovili.',
  },
  en: {
    saved: 'Unfinished changes are saved only in this browser for 24 hours.',
    restored: 'Your unsaved changes have been restored.',
    discard: 'Discard unfinished changes',
    receipt: 'After closing the app, select the receipt photo or file again.',
    unavailable: 'Your browser cannot save unfinished changes. Keep this page open.',
    verifying: 'Verifying your account…',
    accountChanged: 'Your account has changed. Reopen this page to continue.',
    conflict: 'Your unfinished changes were older than the saved record and were not restored.',
  },
  de: {
    saved: 'Unfertige Änderungen werden nur in diesem Browser für 24 Stunden gespeichert.',
    restored: 'Deine ungespeicherten Änderungen wurden wiederhergestellt.',
    discard: 'Unfertige Änderungen verwerfen',
    receipt: 'Wähle nach dem Schließen der App das Belegfoto oder die Datei erneut aus.',
    unavailable: 'Dein Browser kann unfertige Änderungen nicht speichern. Lass diese Seite geöffnet.',
    verifying: 'Dein Konto wird geprüft…',
    accountChanged: 'Dein Konto hat sich geändert. Öffne diese Seite erneut, um fortzufahren.',
    conflict: 'Deine unfertigen Änderungen waren älter als der gespeicherte Eintrag und wurden nicht wiederhergestellt.',
  },
  fr: {
    saved: 'Les modifications en cours sont conservées uniquement dans ce navigateur pendant 24 heures.',
    restored: 'Tes modifications non enregistrées ont été restaurées.',
    discard: 'Abandonner les modifications en cours',
    receipt: 'Après avoir fermé l’application, sélectionne à nouveau la photo ou le fichier du justificatif.',
    unavailable: 'Ton navigateur ne peut pas conserver les modifications en cours. Garde cette page ouverte.',
    verifying: 'Vérification de ton compte…',
    accountChanged: 'Ton compte a changé. Rouvre cette page pour continuer.',
    conflict: 'Tes modifications en cours étaient plus anciennes que les données enregistrées et n’ont pas été restaurées.',
  },
  es: {
    saved: 'Los cambios en curso se guardan solo en este navegador durante 24 horas.',
    restored: 'Se han recuperado tus cambios sin guardar.',
    discard: 'Descartar los cambios en curso',
    receipt: 'Después de cerrar la aplicación, vuelve a seleccionar la foto o el archivo del recibo.',
    unavailable: 'Tu navegador no puede guardar los cambios en curso. Mantén esta página abierta.',
    verifying: 'Verificando tu cuenta…',
    accountChanged: 'Tu cuenta ha cambiado. Vuelve a abrir esta página para continuar.',
    conflict: 'Tus cambios en curso eran anteriores al registro guardado y no se han recuperado.',
  },
  it: {
    saved: 'Le modifiche in corso sono conservate solo in questo browser per 24 ore.',
    restored: 'Le tue modifiche non salvate sono state ripristinate.',
    discard: 'Scarta le modifiche in corso',
    receipt: 'Dopo aver chiuso l’app, seleziona di nuovo la foto o il file della ricevuta.',
    unavailable: 'Il browser non può conservare le modifiche in corso. Tieni aperta questa pagina.',
    verifying: 'Verifica dell’account…',
    accountChanged: 'Il tuo account è cambiato. Riapri questa pagina per continuare.',
    conflict: 'Le modifiche in corso erano precedenti ai dati salvati e non sono state ripristinate.',
  },
  pl: {
    saved: 'Niedokończone zmiany są przechowywane tylko w tej przeglądarce przez 24 godziny.',
    restored: 'Przywróciliśmy Twoje niezapisane zmiany.',
    discard: 'Odrzuć niedokończone zmiany',
    receipt: 'Po zamknięciu aplikacji wybierz ponownie zdjęcie lub plik dokumentu.',
    unavailable: 'Przeglądarka nie może zachować niedokończonych zmian. Pozostaw tę stronę otwartą.',
    verifying: 'Sprawdzamy Twoje konto…',
    accountChanged: 'Konto zostało zmienione. Otwórz tę stronę ponownie, aby kontynuować.',
    conflict: 'Niedokończone zmiany były starsze niż zapisany rekord i nie zostały przywrócone.',
  },
  nl: {
    saved: 'Onvoltooide wijzigingen worden alleen in deze browser 24 uur bewaard.',
    restored: 'Je niet-opgeslagen wijzigingen zijn hersteld.',
    discard: 'Onvoltooide wijzigingen verwijderen',
    receipt: 'Selecteer na het sluiten van de app de foto of het bestand van het bonnetje opnieuw.',
    unavailable: 'Je browser kan onvoltooide wijzigingen niet bewaren. Houd deze pagina open.',
    verifying: 'Je account wordt gecontroleerd…',
    accountChanged: 'Je account is gewijzigd. Open deze pagina opnieuw om door te gaan.',
    conflict: 'Je onvoltooide wijzigingen waren ouder dan de opgeslagen gegevens en zijn niet hersteld.',
  },
  pt: {
    saved: 'As alterações em curso são guardadas apenas neste navegador durante 24 horas.',
    restored: 'As tuas alterações por guardar foram recuperadas.',
    discard: 'Descartar as alterações em curso',
    receipt: 'Depois de fechar a aplicação, seleciona novamente a fotografia ou o ficheiro do comprovativo.',
    unavailable: 'O navegador não consegue guardar as alterações em curso. Mantém esta página aberta.',
    verifying: 'A verificar a tua conta…',
    accountChanged: 'A tua conta mudou. Volta a abrir esta página para continuar.',
    conflict: 'As alterações em curso eram anteriores ao registo guardado e não foram recuperadas.',
  },
  sk: {
    saved: 'Rozpísané údaje sú uložené len v tomto prehliadači na 24 hodín.',
    restored: 'Obnovili sme tvoje neuložené zmeny.',
    discard: 'Zahodiť rozpísané údaje',
    receipt: 'Po zatvorení aplikácie je potrebné fotku alebo súbor dokladu znovu vybrať.',
    unavailable: 'Prehliadač nemôže uložiť rozpísané údaje. Nechaj túto stránku otvorenú.',
    verifying: 'Overujeme účet…',
    accountChanged: 'Účet sa zmenil. Ak chceš pokračovať, túto stránku znovu otvor.',
    conflict: 'Rozpísané zmeny boli staršie než uložený záznam, preto sme ich neobnovili.',
  },
}

export function formDraftCopy(locale: string): FormDraftCopy {
  const language = locale.toLowerCase().split('-')[0]
  return Object.prototype.hasOwnProperty.call(copy, language) ? copy[language] : copy.cs
}
