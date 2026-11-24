'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import localFont from 'next/font/local'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowRight, Check, Copy, RefreshCw, X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { authReturnHref } from '@/lib/auth/return-to'
import { useSignedIn } from '@/lib/useSignedIn'
import { PRO_MONTH_CHECKOUT, type ProMonthOffer as Offer } from '@/lib/promotions/pro-month'
import styles from './ProMonthOffer.module.css'

const offerFont = localFont({ src: '../../app/fonts/GeistVF.woff', display: 'swap', weight: '100 900' })

const UNAVAILABLE: Offer = { status: 'unavailable', codes: [], remaining: 0, total: 5, monthlyAmount: 0, currency: 'CZK' }
const CODE = /^FAKTURO-[A-Z0-9]{6}$/
const DISMISS_KEY = 'fakturo:pro-month-offer-dismissed:v1'

function readOffer(value: unknown): Offer {
  if (!value || typeof value !== 'object') return UNAVAILABLE
  const offer = value as Partial<Offer>
  if (!['available', 'exhausted', 'unavailable'].includes(offer.status ?? '') || offer.currency !== 'CZK' ||
    offer.total !== 5 || !Array.isArray(offer.codes) || offer.codes.length > offer.total ||
    !Number.isSafeInteger(offer.remaining) || Number(offer.remaining) < 0 || Number(offer.remaining) > offer.total ||
    (offer.codes.length > 0 && offer.codes.length !== offer.remaining) ||
    !offer.codes.every(code => typeof code === 'string' && CODE.test(code)) ||
    new Set(offer.codes).size !== offer.codes.length || typeof offer.monthlyAmount !== 'number' ||
    !Number.isFinite(offer.monthlyAmount) || offer.monthlyAmount < 0) return UNAVAILABLE
  // Anonymous visitors get the remaining count without codes; codes need a signed-in account.
  if (offer.status === 'available' && (!offer.remaining || offer.monthlyAmount <= 0)) return UNAVAILABLE
  if (offer.status !== 'available' && (offer.codes.length || offer.remaining)) return UNAVAILABLE
  return offer as Offer
}

function formatMoney(locale: string, amount: number, currency: string) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function ProMonthOffer() {
  const t = useTranslations('proMonthOffer')
  const locale = useLocale()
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
  // The card always sits in the page under the hero, so it never covers screenshots or the CTA.
  const inline = true
  const available = offer?.status === 'available'
  const exhausted = offer?.status === 'exhausted'
  const checkout = signedIn ? PRO_MONTH_CHECKOUT : authReturnHref('/sign-up', PRO_MONTH_CHECKOUT)
  // After signing up or in, the visitor comes back to the homepage, where the codes appear.
  const signInForCodes = authReturnHref('/sign-up', '/')
  const showCodes = Boolean(offer?.codes.length)
  const monthlyPrice = offer?.monthlyAmount
    ? formatMoney(locale, offer.monthlyAmount, offer.currency)
    : ''
  const zeroPrice = offer ? formatMoney(locale, 0, offer.currency) : ''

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
      setNotice(offer.status === 'available' ? t('noticeGone') : '')
    }
  }, [offer, copied, t])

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
        setNotice(t('noticeChanged'))
        return
      }
      setCopied(code)
      setNotice(t('noticeCopied'))
    } catch {
      if (!mounted.current) return
      const field = copyFields.current.get(code)
      field?.focus()
      field?.select()
      setNotice(field ? t('noticeManual') : t('noticeChanged'))
    } finally {
      if (mounted.current) setCopying(null)
    }
  }

  if (!portalHost) return null

  const notification = available && notificationReady && !dismissed ? <section
      className={`${styles.notification} ${inline ? styles.inline : ''}`}
      aria-labelledby="pro-month-offer-title"
      data-pro-month-notification
      hidden={blockedByDialog}
    >
      <div className={styles.offerCopy}>
        <h2 id="pro-month-offer-title">{t('title')}</h2>
        <p className={styles.notificationDescription}>{t('text', { price: monthlyPrice })}</p>
      </div>
      <button ref={trigger} type="button" className={styles.offerAction} onClick={showOffer}>
        {t('cta')}
        <ArrowRight size={16} aria-hidden="true" />
      </button>
      <button type="button" className={styles.dismissButton} aria-label={t('dismiss')} onClick={dismissNotification}>
        <X size={18} aria-hidden="true" />
      </button>
    </section> : null

  return <>
    {inline && notification}
    {createPortal(
    <>
      <div role="status" aria-live="polite" aria-atomic="true" className={styles.announcement}>{available && notificationReady && !dismissed ? t('announcement') : ''}</div>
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
            <span className={styles.dialogKicker}>{t('dialogKicker')}</span>
            <button type="button" className={styles.closeButton} aria-label={t('closeDialog')} onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
          </div>
          <h2 id="pro-month-dialog-title">{t('dialogTitle')}</h2>
          <p id="pro-month-dialog-description" className={styles.description}>{available
            ? t('dialogAvailable')
            : exhausted ? t('dialogExhausted')
              : t('dialogUnavailable')}</p>

          {available ? <>
            <div className={styles.priceLine}><strong>{zeroPrice}</strong><span>{t('priceFirst')}</span><span className={styles.priceDivider} aria-hidden="true" /><span>{t('priceThen', { price: monthlyPrice })}</span></div>
            {showCodes ? <>
            <div className={styles.codeList} aria-label={t('codesLabel')}>
              {offer.codes.map((code, index) => <div key={code} className={`${styles.codeRow} ${copied === code ? styles.codeCopied : ''}`}>
                <span className={styles.codeIndex} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <input
                  ref={element => { if (element) copyFields.current.set(code, element); else copyFields.current.delete(code) }}
                  className={styles.codeInput}
                  value={code}
                  readOnly
                  aria-label={t('codeLabel', { code })}
                  onFocus={event => event.currentTarget.select()}
                  spellCheck={false}
                />
                <button type="button" className={styles.copyButton} disabled={Boolean(copying)} onClick={() => { void copyCode(code) }} aria-label={t('copyCode', { code })}>
                  {copied === code ? <Check size={16} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}<span>{copied === code ? t('copied') : copying === code ? t('copying') : t('copy')}</span>
                </button>
              </div>)}
            </div>
            <div className={styles.notice} role="status" aria-live="polite">{notice || t('noticeDefault')}</div>
            <Link href={checkout} prefetch={false} className={styles.checkoutButton}>{t('checkout')} <ArrowRight size={17} aria-hidden="true" /></Link>
            </> : <>
            <div className={styles.notice} role="status" aria-live="polite">{t('signInForCodes', { count: offer.remaining })}</div>
            <Link href={signInForCodes} prefetch={false} className={styles.checkoutButton}>{t('signInForCodesCta')} <ArrowRight size={17} aria-hidden="true" /></Link>
            </>}
            <p className={styles.terms}>{t('terms', { price: monthlyPrice })}</p>
          </> : <div className={styles.unavailableState}>
            <p>{exhausted ? t('exhaustedBody') : t('unavailableBody')}</p>
            {exhausted ? <Link href="/cenik" className={styles.checkoutButton}>{t('browsePlans')} <ArrowRight size={17} aria-hidden="true" /></Link>
              : <button type="button" disabled={refreshing} className={styles.checkoutButton} onClick={() => { void refresh() }}><RefreshCw size={16} aria-hidden="true" />{refreshing ? t('retrying') : t('retry')}</button>}
          </div>}
        </div>
      </dialog>
    </>, portalHost,
  )}
  </>
}
