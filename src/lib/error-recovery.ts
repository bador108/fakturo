import type { Locale } from '@/lib/countries'

type RecoveryCopy = { title: string; text: string; retry: string; reload: string; home: string }

// Kept independent of translation providers: recovery also handles a failed locale layout.
export const recoveryCopy: Record<Locale, RecoveryCopy> = {
  cs: { title: 'Stránku se nepodařilo načíst', text: 'Zkuste to znovu. Pokud potíže trvají, obnovte stránku nebo se vraťte na úvod.', retry: 'Zkusit znovu', reload: 'Obnovit stránku', home: 'Na úvod' },
  en: { title: 'This page could not be loaded', text: 'Please try again. If the problem continues, reload the page or return to the home page.', retry: 'Try again', reload: 'Reload page', home: 'Home' },
  de: { title: 'Die Seite konnte nicht geladen werden', text: 'Bitte versuchen Sie es erneut. Wenn das Problem weiterhin besteht, laden Sie die Seite neu oder kehren Sie zur Startseite zurück.', retry: 'Erneut versuchen', reload: 'Seite neu laden', home: 'Zur Startseite' },
  fr: { title: 'Impossible de charger cette page', text: 'Veuillez réessayer. Si le problème persiste, rechargez la page ou revenez à l’accueil.', retry: 'Réessayer', reload: 'Recharger la page', home: 'Accueil' },
  es: { title: 'No se ha podido cargar esta página', text: 'Inténtalo de nuevo. Si el problema continúa, recarga la página o vuelve al inicio.', retry: 'Intentar de nuevo', reload: 'Recargar página', home: 'Inicio' },
  it: { title: 'Impossibile caricare la pagina', text: 'Riprova. Se il problema persiste, ricarica la pagina o torna alla pagina iniziale.', retry: 'Riprova', reload: 'Ricarica la pagina', home: 'Pagina iniziale' },
  pl: { title: 'Nie udało się wczytać strony', text: 'Spróbuj ponownie. Jeśli problem nadal występuje, odśwież stronę lub wróć na stronę główną.', retry: 'Spróbuj ponownie', reload: 'Odśwież stronę', home: 'Strona główna' },
  nl: { title: 'Deze pagina kon niet worden geladen', text: 'Probeer het opnieuw. Als het probleem aanhoudt, vernieuw dan de pagina of ga terug naar de startpagina.', retry: 'Opnieuw proberen', reload: 'Pagina vernieuwen', home: 'Startpagina' },
  pt: { title: 'Não foi possível carregar esta página', text: 'Tente novamente. Se o problema persistir, recarregue a página ou volte ao início.', retry: 'Tentar novamente', reload: 'Recarregar página', home: 'Início' },
  sk: { title: 'Stránku sa nepodarilo načítať', text: 'Skúste to znova. Ak problémy pretrvávajú, obnovte stránku alebo sa vráťte na úvod.', retry: 'Skúsiť znova', reload: 'Obnoviť stránku', home: 'Na úvod' },
}

export function recoveryLocale(pathname: string): Locale {
  const candidate = pathname.split('/')[1]
  return Object.hasOwn(recoveryCopy, candidate) ? candidate as Locale : 'cs'
}

export function recoveryHome(locale: Locale): string {
  return locale === 'cs' ? '/' : `/${locale}`
}
