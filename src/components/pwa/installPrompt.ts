// Chrome/Edge pošlou `beforeinstallprompt` hned po načtení, dřív než se vykreslí sidebar —
// událost proto chytáme globálně a tlačítko si ji vyzvedne, až bude potřeba.

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export const INSTALL_READY = 'fakturo:install-ready'

let deferred: InstallPromptEvent | null = null

export function captureInstallPrompt() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    window.dispatchEvent(new Event(INSTALL_READY))
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    window.dispatchEvent(new Event(INSTALL_READY))
  })
}

export const getInstallPrompt = () => deferred
export const clearInstallPrompt = () => { deferred = null }

export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

// Safari na iPhonu/iPadu instalační dialog nemá — appka se přidává přes Sdílet → Přidat na plochu.
export function isIosSafari(): boolean {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
}
