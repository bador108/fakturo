'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import localFont from 'next/font/local'
import { ArrowRight, Check, Copy, Gift, RefreshCw, X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { authReturnHref } from '@/lib/auth/return-to'
import { useSignedIn } from '@/lib/useSignedIn'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { PRO_MONTH_CHECKOUT, type ProMonthOffer as Offer } from '@/lib/promotions/pro-month'
import styles from './ProMonthOffer.module.css'

const offerFont = localFont({ src: '../../app/fonts/GeistVF.woff', display: 'swap', weight: '100 900' })

const UNAVAILABLE: Offer = { status: 'unavailable', codes: [], total: 5, monthlyAmount: 0, currency: 'CZK' }
const CODE = /^FAKTURO-[A-Z0-9]{6}$/
const DISMISS_KEY = 'fakturo:pro-month-offer-dismissed:v1'

function readOffer(value: unknown): Offer {
  if (!value || typeof value !== 'object') return UNAVAILABLE
  const offer = value as Partial<Offer>
  if (!['available', 'exhausted', 'unavailable'].includes(offer.status ?? '') || offer.currency !== 'CZK' ||
    offer.total !== 5 || !Array.isArray(offer.codes) || offer.codes.length > offer.total ||
    !offer.codes.every(code => typeof code === 'string' && CODE.test(code)) ||
    new Set(offer.codes).size !== offer.codes.length || typeof offer.monthlyAmount !== 'number' ||
    !Number.isFinite(offer.monthlyAmount) || offer.monthlyAmount < 0) return UNAVAILABLE
  if (offer.status === 'available' && (!offer.codes.length || offer.monthlyAmount <= 0)) return UNAVAILABLE
  if (offer.status !== 'available' && offer.codes.length) return UNAVAILABLE
  return offer as Offer
}

export function ProMonthOffer() {
  const signedIn = useSignedIn()
  const [offer, setOffer] = useState<Offer | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [copying, setCopying] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [notificationReady, setNotificationReady] = useState(false)
  const [blockedByDialog, setBlockedByDialog] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const request = useRef<AbortController | null>(null)
  const copyFields = useRef(new Map<string, HTMLInputElement>())
  const mounted = useRef(true)
  const latestOffer = useRef<Offer | null>(null)
  // Phones show the offer as a card in the page under the hero, never as an overlay.
  const inline = useMediaQuery('(max-width: 540px)') === true
  const available = offer?.status === 'available'
  const exhausted = offer?.status === 'exhausted'
  const checkout = signedIn ? PRO_MONTH_CHECKOUT : authReturnHref('/sign-up', PRO_MONTH_CHECKOUT)
  const monthlyPrice = offer?.monthlyAmount
    ? new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: offer.currency, minimumFractionDigits: Number.isInteger(offer.monthlyAmount) ? 0 : 2, maximumFractionDigits: 2 }).format(offer.monthlyAmount)
    : ''

  const refresh = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    let timedOut = false
    const timeout = window.setTimeout(() => { timedOut = true; controller.abort() }, 12_000)
    const isCurrent = () => mounted.current && request.current === controller
    setRefreshing(true)
    try {
      const response = await fetch('/api/promotions/pro-month', { signal: controller.signal, cache: 'no-store' })
      const next = response.ok ? readOffer(await response.json()) : UNAVAILABLE
      if (isCurrent() && !controller.signal.aborted) setOffer(next)
    } catch {
      if (isCurrent() && (!controller.signal.aborted || timedOut)) setOffer(UNAVAILABLE)
    } finally {
      window.clearTimeout(timeout)
      if (isCurrent()) setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    setPortalHost(document.body)
    let alreadyDismissed = false
    try { alreadyDismissed = sessionStorage.getItem(DISMISS_KEY) === '1' } catch { /* Dismissal still works in memory. */ }
    setDismissed(alreadyDismissed)
    if (!alreadyDismissed) void refresh()
    return () => { mounted.current = false; request.current?.abort() }
  }, [refresh])

  useEffect(() => {
    if (!available || dismissed) {
      setNotificationReady(false)
      return
    }
    const updateVisibility = () => {
      const blockingDialog = Array.from(document.querySelectorAll<HTMLElement>('dialog[open], [aria-modal="true"]'))
        .some(element => element !== dialog.current && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden')
      setBlockedByDialog(blockingDialog)
      setNotificationReady(document.visibilityState === 'visible' && !blockingDialog)
    }
    // Recheck only when a modal or its visibility changes, not four times a second.
    const modalSelector = 'dialog, [aria-modal="true"]'
    const containsModal = (node: Node) => node instanceof Element &&
      (node.matches(modalSelector) || Boolean(node.querySelector(modalSelector)))
    let frame: number | null = null
    const scheduleUpdate = () => {
      if (frame !== null) return
      frame = window.requestAnimationFrame(() => {
        frame = null
        updateVisibility()
      })
    }
    const observer = new MutationObserver(records => {
      if (records.some(record => record.type === 'childList'
        ? [...record.addedNodes, ...record.removedNodes].some(containsModal)
        : record.attributeName === 'open' || record.attributeName === 'aria-modal' || containsModal(record.target))) scheduleUpdate()
    })
    observer.observe(document.body, {
      subtree: true, childList: true, attributes: true,
      attributeFilter: ['open', 'aria-modal', 'hidden', 'class', 'style'],
    })
    const onTransitionEnd = (event: Event) => {
      if (event.target instanceof Node && containsModal(event.target)) scheduleUpdate()
    }
    updateVisibility()
    document.addEventListener('visibilitychange', updateVisibility)
    document.addEventListener('transitionend', onTransitionEnd)
    document.addEventListener('animationend', onTransitionEnd)
    window.addEventListener('resize', scheduleUpdate)
    return () => {
      observer.disconnect()
      if (frame !== null) window.cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', updateVisibility)
      document.removeEventListener('transitionend', onTransitionEnd)
      document.removeEventListener('animationend', onTransitionEnd)
      window.removeEventListener('resize', scheduleUpdate)
    }
  }, [available, dismissed])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [open])

  useEffect(() => {
    if (!open && !(available && notificationReady && !dismissed && !blockedByDialog)) return
    const interval = window.setInterval(() => { void refresh() }, 60_000)
    return () => window.clearInterval(interval)
  }, [open, available, notificationReady, dismissed, blockedByDialog, refresh])

  useEffect(() => {
    latestOffer.current = offer
    if (copied && offer && !offer.codes.includes(copied)) {
      setCopied(null)
      setNotice(offer.status === 'available' ? 'Tento kód už není dostupný. Vyber si jiný.' : '')
    }
  }, [offer, copied])

  function showOffer() {
    if (!dialog.current || dialog.current.open) return
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setNotice('')
    dialog.current.showModal()
    setOpen(true)
    void refresh()
  }

  function closeOffer() {
    setOpen(false)
    setNotice('')
    const target = trigger.current ?? previousFocus.current
    if (target?.isConnected && target.getClientRects().length) target.focus({ preventScroll: true })
    else {
      const main = document.querySelector('main')
      if (main) {
        const hadTabIndex = main.hasAttribute('tabindex')
        if (!hadTabIndex) main.tabIndex = -1
        main.focus({ preventScroll: true })
        if (!hadTabIndex) main.removeAttribute('tabindex')
      }
    }
  }

  function dismissNotification() {
    setDismissed(true)
    try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* No persistence is needed to close this visit. */ }
  }

  async function copyCode(code: string) {
    setCopying(code)
    setNotice('')
    try {
      await navigator.clipboard.writeText(code)
      if (!mounted.current) return
      if (!latestOffer.current?.codes.includes(code)) {
        setCopied(null)
        setNotice('Dostupnost se mezitím změnila. Vyber si kód z aktuálního seznamu.')
        return
      }
      setCopied(code)
      setNotice('Kód je zkopírovaný. Vlož ho do pole pro promo kód v platební bráně.')
    } catch {
      if (!mounted.current) return
      const field = copyFields.current.get(code)
      field?.focus()
      field?.select()
      setNotice(field ? 'Kód jsme označili. Zkopíruj ho ručně a vlož ho v platební bráně.' : 'Dostupnost se mezitím změnila. Vyber si kód z aktuálního seznamu.')
    } finally {
      if (mounted.current) setCopying(null)
    }
  }

  if (!portalHost) return null

  const notification = available && notificationReady && !dismissed ? <section
      className={`${styles.notification} ${inline ? styles.inline : ''} ${offerFont.className}`}
      aria-labelledby="pro-month-offer-title"
      data-pro-month-notification
      hidden={blockedByDialog}
    >
      <button type="button" className={styles.dismissButton} aria-label="Zavřít oznámení" onClick={dismissNotification}><X size={17} aria-hidden="true" /></button>
      <div className={styles.offerEyebrow}><Gift size={14} aria-hidden="true" /> Malý dárek na velký start</div>
      <div className={styles.offerHero}>
        <div className={styles.offerCopy}>
          <h2 id="pro-month-offer-title">První měsíc<br /><span>na nás.</span></h2>
          <p className={styles.notificationDescription}>Vyzkoušej Fakturo Pro.<br />Na celý měsíc zdarma.</p>
        </div>
        <div className={styles.voucherArt} aria-hidden="true">
          <div className={styles.voucherBack} />
          <div className={styles.voucher}>
            <span className={styles.voucherBrand}>fakturo</span>
            <span className={styles.voucherValue}>0<span>Kč</span></span>
            <span className={styles.voucherCaption}>Tvůj první měsíc</span>
            <span className={styles.voucherStub}>Fakturo Pro <ArrowRight size={12} /></span>
          </div>
        </div>
      </div>
      <div className={styles.availability}>
        <p><span>Dostupné kupony</span><strong>{offer.codes.length} z {offer.total}</strong></p>
        <div className={styles.availabilityTrack} aria-hidden="true">
          {Array.from({ length: offer.total }, (_, index) => <span key={index} data-available={index < offer.codes.length} />)}
        </div>
      </div>
      <button ref={trigger} type="button" className={styles.offerAction} onClick={showOffer}>Vybrat kupon zdarma <span><ArrowRight size={17} aria-hidden="true" /></span></button>
      <p className={styles.renewalTerms}>Poté {monthlyPrice} / měsíc. Zrušení kdykoliv.</p>
    </section> : null

  return <>
    {inline && notification}
    {createPortal(
    <>
      <div role="status" aria-live="polite" aria-atomic="true" className={styles.announcement}>{available && notificationReady && !dismissed ? 'Máme pro tebe nabídku prvního měsíce Fakturo Pro zdarma.' : ''}</div>
      {!inline && notification}
      <dialog
        ref={dialog}
        className={`${styles.dialog} ${offerFont.className}`}
        aria-labelledby="pro-month-dialog-title"
        aria-describedby="pro-month-dialog-description"
        onClose={closeOffer}
        onClick={event => {
          if (event.target !== event.currentTarget) return
          const bounds = event.currentTarget.getBoundingClientRect()
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.current?.close()
        }}
      >
        <div className={styles.dialogBody}>
          <div className={styles.dialogTop}>
            <span className={styles.dialogKicker}><Gift size={16} aria-hidden="true" /> MĚSÍC NA NÁS</span>
            <button type="button" className={styles.closeButton} aria-label="Zavřít nabídku" onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
          </div>
          <h2 id="pro-month-dialog-title">Tvůj první měsíc<br />s Fakturo <span>Pro.</span></h2>
          <p id="pro-month-dialog-description" className={styles.description}>{available
            ? 'Vyber si jeden z dostupných kódů. Zkopíruj ho a zadej v platební bráně při aktivaci měsíčního Pro.'
            : exhausted ? 'Všech pět jednorázových kódů už bylo uplatněných.'
              : 'Dostupnost kódů se nyní nepodařilo ověřit. Zkus to prosím znovu.'}</p>

          {available ? <>
            <div className={styles.priceLine}><strong>0 Kč</strong><span>první měsíc</span><span className={styles.priceDivider} aria-hidden="true" /><span>poté {monthlyPrice} / měsíc</span></div>
            <div className={styles.codeList} aria-label="Dostupné promo kódy">
              {offer.codes.map((code, index) => <div key={code} className={`${styles.codeRow} ${copied === code ? styles.codeCopied : ''}`}>
                <span className={styles.codeIndex} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <input
                  ref={element => { if (element) copyFields.current.set(code, element); else copyFields.current.delete(code) }}
                  className={styles.codeInput}
                  value={code}
                  readOnly
                  aria-label={`Promo kód ${code}`}
                  onFocus={event => event.currentTarget.select()}
                  spellCheck={false}
                />
                <button type="button" className={styles.copyButton} disabled={Boolean(copying)} onClick={() => { void copyCode(code) }} aria-label={`Zkopírovat kód ${code}`}>
                  {copied === code ? <Check size={16} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}<span>{copied === code ? 'Zkopírováno' : copying === code ? 'Kopírujeme' : 'Zkopírovat'}</span>
                </button>
              </div>)}
            </div>
            <div className={styles.notice} role="status" aria-live="polite">{notice || 'Každý kód lze uplatnit jednou. Zkopírování kód nerezervuje.'}</div>
            <Link href={checkout} prefetch={false} className={styles.checkoutButton}>Pokračovat k měsíčnímu Pro <ArrowRight size={17} aria-hidden="true" /></Link>
            <p className={styles.terms}>Nabídka platí pro aktivaci nového měsíčního předplatného Pro. Po prvním měsíci se předplatné obnoví za {monthlyPrice} měsíčně, dokud ho nezrušíš. Vypnout ho můžeš kdykoliv v Nastavení. Platnost kódu ověří platební brána.</p>
          </> : <div className={styles.unavailableState}>
            <p>{exhausted ? 'Fakturo můžeš dál používat zdarma nebo si vybrat plán, který ti sedne.' : 'Žádný kód jsme ti nezarezervovali. Po ověření tady uvidíš aktuální nabídku.'}</p>
            {exhausted ? <Link href="/cenik" className={styles.checkoutButton}>Prohlédnout tarify <ArrowRight size={17} aria-hidden="true" /></Link>
              : <button type="button" disabled={refreshing} className={styles.checkoutButton} onClick={() => { void refresh() }}><RefreshCw size={16} aria-hidden="true" />{refreshing ? 'Ověřujeme dostupnost' : 'Ověřit dostupnost znovu'}</button>}
          </div>}
        </div>
      </dialog>
    </>, portalHost,
  )}
  </>
}
