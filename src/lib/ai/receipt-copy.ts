import type { AssistantLocale } from '../assistant/types'
const rows: Record<AssistantLocale, [string, string]> = {
  cs: ['Při rozpoznání se fotka odešle službě NVIDIA. Když není dostupná, zkusíme čtení v prohlížeči. Údaje před uložením zkontroluj.', 'Přečíst údaje z fotky'],
  en: ['Recognition sends the photo to NVIDIA. If unavailable, we try reading it in your browser. Check the details before saving.', 'Read details from photo'],
  de: ['Zur Erkennung wird das Foto an NVIDIA gesendet. Falls nicht verfügbar, versuchen wir es im Browser. Prüfe die Angaben vor dem Speichern.', 'Angaben aus Foto lesen'],
  fr: ['La reconnaissance envoie la photo à NVIDIA. Si le service est indisponible, nous essayons dans ton navigateur. Vérifie les données avant d’enregistrer.', 'Lire les données de la photo'],
  es: ['El reconocimiento envía la foto a NVIDIA. Si no está disponible, lo intentamos en tu navegador. Revisa los datos antes de guardar.', 'Leer datos de la foto'],
  it: ['Il riconoscimento invia la foto a NVIDIA. Se non disponibile, proviamo nel browser. Controlla i dati prima di salvare.', 'Leggi i dati dalla foto'],
  pl: ['Rozpoznawanie wysyła zdjęcie do NVIDIA. Gdy usługa jest niedostępna, próbujemy w przeglądarce. Sprawdź dane przed zapisaniem.', 'Odczytaj dane ze zdjęcia'],
  nl: ['Voor herkenning wordt de foto naar NVIDIA gestuurd. Als de dienst niet beschikbaar is, proberen we het in je browser. Controleer de gegevens voor het opslaan.', 'Gegevens uit foto lezen'],
  pt: ['O reconhecimento envia a foto para a NVIDIA. Se não estiver disponível, tentamos no navegador. Confere os dados antes de guardar.', 'Ler dados da foto'],
  sk: ['Pri rozpoznaní sa fotka odošle službe NVIDIA. Keď nie je dostupná, skúsime čítanie v prehliadači. Údaje pred uložením skontroluj.', 'Prečítať údaje z fotky'],
}
const layoutLabels: Record<AssistantLocale, string> = {
  cs: 'Podrobně přečíst složitý doklad', en: 'Read a complex document in detail', de: 'Komplexen Beleg detailliert lesen',
  fr: 'Lire un document complexe en détail', es: 'Leer un documento complejo en detalle', it: 'Leggi un documento complesso in dettaglio',
  pl: 'Odczytaj szczegóły złożonego dokumentu', nl: 'Complex document gedetailleerd lezen', pt: 'Ler um documento complexo em detalhe', sk: 'Podrobne prečítať zložitý doklad',
}
export function receiptVisionCopy(locale: AssistantLocale) { const [notice, read] = rows[locale] ?? rows.cs; return { notice, read, readLayout: layoutLabels[locale] ?? layoutLabels.cs } }
