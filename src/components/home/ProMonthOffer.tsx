'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Copy, Gift, RefreshCw, X } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { authReturnHref } from '@/lib/auth/return-to'
import { useSignedIn } from '@/lib/useSignedIn'
import { PRO_MONTH_CHECKOUT, type ProMonthOffer as Offer } from '@/lib/promotions/pro-month'
import styles from './ProMonthOffer.module.css'

const UNAVAILABLE: Offer = { status: 'unavailable', codes: [], total: 5, monthlyAmount: 0, currency: 'CZK' }
const CODE = /^FAKTURO-[A-Z0-9]{6}$/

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
  const dialog = useRef<HTMLDialogElement>(null)
  const section = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const request = useRef<AbortController | null>(null)
  const copyFields = useRef(new Map<string, HTMLInputElement>())
  const mounted = useRef(true)
  const latestOffer = useRef<Offer | null>(null)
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
    void refresh()
    return () => { mounted.current = false; request.current?.abort() }
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const interval = window.setInterval(() => { void refresh() }, 60_000)
    return () => { window.clearInterval(interval); document.body.style.overflow = previousOverflow }
  }, [open, refresh])

  useEffect(() => {
    latestOffer.current = offer
    if (copied && offer && !offer.codes.includes(copied)) {
      setCopied(null)
      setNotice(offer.status === 'available' ? 'Tento kód už není dostupný. Vyber si jiný.' : '')
    }
  }, [offer, copied])

  function showOffer() {
    if (!dialog.current || dialog.current.open) return
    setNotice('')
    dialog.current.showModal()
    setOpen(true)
    void refresh()
  }

  function closeOffer() {
    setOpen(false)
    setNotice('')
    if (trigger.current) trigger.current.focus()
    else section.current?.focus({ preventScroll: true })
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

  return (
    <section ref={section} className={styles.section} aria-labelledby="pro-month-offer-title" tabIndex={-1}>
      <div className={styles.invitation}>
        <div className={styles.ticket} aria-hidden="true">
          <span className={styles.ticketLabel}>FAKTURO PRO</span>
          <span className={styles.ticketValue}>{available ? '0' : '1'}<span>{available ? 'Kč' : 'měsíc'}</span></span>
          <span className={styles.ticketBottom}>{available ? 'PRVNÍ MĚSÍC' : 'PRO TVOJE PODNIKÁNÍ'}</span>
        </div>
        <div className={styles.invitationContent}>
          <div className={styles.eyebrow}><Gift size={14} aria-hidden="true" /> {available ? 'Malý dárek do začátku' : exhausted ? 'Akce je vyčerpaná' : 'Měsíc s Fakturo Pro'}</div>
          <h2 id="pro-month-offer-title">{available ? 'První měsíc Pro je na nás.' : exhausted ? 'Všech pět kódů je využitých.' : 'Vyzkoušej Fakturo Pro.'}</h2>
          <p>{available
            ? 'Vezmi si jednorázový kód a vyzkoušej všechny funkce Pro za 0 Kč.'
            : exhausted ? 'Díky za zájem. Všechny kódy z této akce už byly uplatněné.'
              : offer ? 'Dostupnost akčních kódů se teď nepodařilo ověřit.' : 'Ověřujeme dostupnost akčních kódů.'}</p>
        </div>
        <div className={styles.invitationAction}>
          {available ? <>
            <span className={styles.availability}><span aria-hidden="true" /> {offer.codes.length} z {offer.total} kódů k dispozici</span>
            <button ref={trigger} type="button" className={styles.primaryButton} onClick={showOffer}>Vybrat si kód <ArrowRight size={16} aria-hidden="true" /></button>
          </> : exhausted ? <Link href="/cenik" className={styles.secondaryButton}>Prohlédnout tarify <ArrowRight size={16} aria-hidden="true" /></Link>
            : <button type="button" className={styles.secondaryButton} disabled={refreshing || !offer} onClick={() => { void refresh() }}><RefreshCw size={15} aria-hidden="true" /> {refreshing || !offer ? 'Ověřujeme nabídku' : 'Zkusit znovu'}</button>}
        </div>
      </div>

      <dialog
        ref={dialog}
        className={styles.dialog}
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
    </section>
  )
}
