const en = {
  retry: 'Try again',
  connectTitle: 'Connect your Windows app', connectDescription: 'Continue with the account shown below. Only the app that requested this connection can use it.',
  connect: 'Connect this account', connecting: 'Connecting…', connected: 'Your connection is ready. Continue in the Fakturo app.',
  reopen: 'Return to the app', invalid: 'This connection link is invalid. Start signing in again from the Windows app.',
  failed: 'The app could not be connected. Please try again from the Windows app.',
  startTitle: 'Your Fakturo, in its own window', startDescription: 'Use your existing account. Your browser will securely connect it to this app.',
  signIn: 'Connect my account', waiting: 'Complete the connection in your browser. You can then return here.',
  signingIn: 'Signing you in…', browserOnly: 'Open the installed Fakturo app to sign in.', back: 'Back to dashboard',
}
const cs: typeof en = {
  retry: 'Zkusit znovu',
  connectTitle: 'Propoj aplikaci pro Windows', connectDescription: 'Pokračuj s účtem uvedeným níže. Propojení může použít jen aplikace, která o něj požádala.',
  connect: 'Propojit tento účet', connecting: 'Propojuji…', connected: 'Propojení je připravené. Pokračuj v aplikaci Fakturo.',
  reopen: 'Vrátit se do aplikace', invalid: 'Odkaz na propojení není platný. Spusť přihlášení znovu z Windows aplikace.',
  failed: 'Aplikaci se nepodařilo propojit. Zkus přihlášení znovu z Windows aplikace.',
  startTitle: 'Tvoje Fakturo ve vlastním okně', startDescription: 'Použij svůj stávající účet. Prohlížeč ho bezpečně propojí s touto aplikací.',
  signIn: 'Propojit můj účet', waiting: 'Dokonči propojení v prohlížeči. Potom se vrátíš sem.',
  signingIn: 'Přihlašuji tě…', browserOnly: 'Pro přihlášení otevři nainstalovanou aplikaci Fakturo.', back: 'Zpět na dashboard',
}
const sk: typeof en = {
  retry: 'Skúsiť znova',
  connectTitle: 'Prepoj aplikáciu pre Windows', connectDescription: 'Pokračuj s účtom uvedeným nižšie. Prepojenie môže použiť iba aplikácia, ktorá oň požiadala.',
  connect: 'Prepojiť tento účet', connecting: 'Prepájam…', connected: 'Prepojenie je pripravené. Pokračuj v aplikácii Fakturo.',
  reopen: 'Vrátiť sa do aplikácie', invalid: 'Odkaz na prepojenie nie je platný. Spusť prihlásenie znova z Windows aplikácie.',
  failed: 'Aplikáciu sa nepodarilo prepojiť. Skús prihlásenie znova z Windows aplikácie.',
  startTitle: 'Tvoje Fakturo vo vlastnom okne', startDescription: 'Použi svoj existujúci účet. Prehliadač ho bezpečne prepojí s touto aplikáciou.',
  signIn: 'Prepojiť môj účet', waiting: 'Dokonči prepojenie v prehliadači. Potom sa vrátiš sem.',
  signingIn: 'Prihlasujem ťa…', browserOnly: 'Na prihlásenie otvor nainštalovanú aplikáciu Fakturo.', back: 'Späť na dashboard',
}
export function desktopCopy(locale: string): typeof en {
  return locale === 'cs' ? cs : locale === 'sk' ? sk : en
}
