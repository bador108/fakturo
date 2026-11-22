'use client'

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslations } from 'next-intl'
import { AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Vlastní potvrzovací okna místo window.confirm / alert / prompt.
 * Každá metoda vrací Promise, takže volání zůstává stejně krátké jako u nativního okna:
 *   if (!await confirmAction({ title, description, tone: 'danger' })) return
 */
export type DialogTone = 'default' | 'danger'

export interface ConfirmOptions {
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  /** 'danger' = nevratná akce (storno, mazání): červené tlačítko a výchozí focus na Zrušit */
  tone?: DialogTone
}

export interface NoticeOptions {
  title: string
  description?: string
  okLabel?: string
}

export interface TextOptions {
  title: string
  description?: string
  /** popisek pole pro čtečky obrazovky */
  label?: string
  defaultValue?: string
  confirmLabel?: string
  cancelLabel?: string
  /** jen ke zkopírování (náhrada window.prompt u odkazů): pole jen pro čtení a tlačítko Kopírovat */
  copy?: boolean
}

type Request =
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: 'notice'; options: NoticeOptions; resolve: () => void }
  | { kind: 'text'; options: TextOptions; resolve: (value: string | null) => void }

interface DialogContextValue {
  confirmAction: (options: ConfirmOptions) => Promise<boolean>
  showNotice: (options: NoticeOptions) => Promise<void>
  askText: (options: TextOptions) => Promise<string | null>
}

const DialogContext = createContext<DialogContextValue | null>(null)

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

function cancelRequest(request: Request) {
  if (request.kind === 'confirm') request.resolve(false)
  else if (request.kind === 'notice') request.resolve()
  else request.resolve(null)
}

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null)
  const current = useRef<Request | null>(null)
  const opener = useRef<HTMLElement | null>(null)

  const open = useCallback((next: Request) => {
    // Nové okno nahradí případné otevřené: to staré se vyhodnotí jako Zrušit.
    if (current.current) cancelRequest(current.current)
    else opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    current.current = next
    setRequest(next)
  }, [])

  const close = useCallback(() => {
    current.current = null
    setRequest(null)
    const target = opener.current
    opener.current = null
    // Focus zpátky na tlačítko, které okno otevřelo (až po odmontování okna).
    requestAnimationFrame(() => { if (target?.isConnected) target.focus({ preventScroll: true }) })
  }, [])

  const confirmAction = useCallback((options: ConfirmOptions) => new Promise<boolean>(resolve => open({ kind: 'confirm', options, resolve })), [open])
  const showNotice = useCallback((options: NoticeOptions) => new Promise<void>(resolve => open({ kind: 'notice', options, resolve })), [open])
  const askText = useCallback((options: TextOptions) => new Promise<string | null>(resolve => open({ kind: 'text', options, resolve })), [open])

  useEffect(() => () => { if (current.current) cancelRequest(current.current) }, [])

  return (
    <DialogContext.Provider value={{ confirmAction, showNotice, askText }}>
      {children}
      {request && <ConfirmDialogView request={request} onDone={close} />}
    </DialogContext.Provider>
  )
}

export function useConfirmDialog(): DialogContextValue {
  const ctx = useContext(DialogContext)
  if (!ctx) throw new Error('useConfirmDialog musí být použito uvnitř <ConfirmDialogProvider>')
  return ctx
}

const buttonBase = 'inline-flex min-h-12 w-full items-center justify-center rounded-fk-control px-4 text-base font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 enabled:active:scale-[0.98] motion-reduce:transition-none motion-reduce:enabled:active:scale-100 sm:min-h-10 sm:w-auto sm:text-sm'
const cancelClass = `${buttonBase} border border-fk-line-strong bg-fk-surface text-fk-ink hover:bg-fk-sunken focus-visible:ring-fk-muted`
const confirmClass: Record<DialogTone, string> = {
  default: `${buttonBase} bg-fk-accent text-white hover:bg-fk-accent-strong focus-visible:ring-fk-accent`,
  // red-600 s bílým textem má kontrast 4,83:1 (WCAG AA), hover red-700 6,47:1
  danger: `${buttonBase} bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600`,
}

/** Samotné okno — exportované kvůli lokálním náhledům; v appce ho vykresluje jen provider. */
export function ConfirmDialogView({ request, onDone }: { request: Request; onDone: () => void }) {
  const t = useTranslations('common')
  const titleId = useId()
  const descriptionId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(request.kind === 'text' ? request.options.defaultValue ?? '' : '')
  const [copyFailed, setCopyFailed] = useState(false)

  const tone: DialogTone = request.kind === 'confirm' ? request.options.tone ?? 'default' : 'default'
  const { title, description } = request.options

  const cancel = useCallback(() => { cancelRequest(request); onDone() }, [request, onDone])

  function accept() {
    if (request.kind === 'confirm') request.resolve(true)
    else if (request.kind === 'notice') request.resolve()
    else {
      if (request.options.copy) {
        const input = inputRef.current
        input?.focus()
        input?.select()
        let copied = false
        try { copied = document.execCommand('copy') } catch { copied = false }
        if (!copied) { setCopyFailed(true); return }
      }
      request.resolve(value)
    }
    onDone()
  }

  // Úvodní focus: u nevratných akcí na Zrušit (Enter tak okno jen zavře), jinak na potvrzení, u textu na pole.
  useEffect(() => {
    if (request.kind === 'text') { inputRef.current?.focus({ preventScroll: true }); inputRef.current?.select() }
    else if (tone === 'danger') cancelRef.current?.focus({ preventScroll: true })
    else confirmRef.current?.focus({ preventScroll: true })
  }, [request, tone])

  // Pozadí se pod oknem neposouvá; šířka posuvníku se nahradí paddingem, aby stránka neposkočila.
  useEffect(() => {
    const { body, documentElement } = document
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    const scrollbar = window.innerWidth - documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`
    // Plovoucí Faktík (z-index 10000) by na mobilu zakryl tlačítka okna — po dobu okna se schová.
    documentElement.dataset.dialog = 'open'
    return () => { body.style.overflow = previous.overflow; body.style.paddingRight = previous.paddingRight; delete documentElement.dataset.dialog }
  }, [])

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); return }
    if (event.key !== 'Tab' || !panelRef.current) return
    // Focus zůstává uvnitř okna.
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE))
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }

  const confirmLabel = request.kind === 'confirm'
    ? request.options.confirmLabel ?? t('dialog.ok')
    : request.kind === 'notice'
      ? request.options.okLabel ?? t('dialog.ok')
      : request.options.confirmLabel ?? (request.options.copy ? t('dialog.copy') : t('dialog.ok'))
  const cancelLabel = request.kind === 'notice' ? null : request.options.cancelLabel ?? (request.kind === 'text' && request.options.copy ? t('close') : t('cancel'))

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-fk-ink/40 animate-[backdrop-in_0.18s_ease-out_both] motion-reduce:animate-none sm:items-center sm:p-6"
      onMouseDown={event => { if (event.target === event.currentTarget) cancel() }}
      data-testid="confirm-dialog-backdrop"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role={request.kind === 'text' ? 'dialog' : 'alertdialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        data-testid="confirm-dialog"
        data-tone={tone}
        onKeyDown={onKeyDown}
        className="relative w-full rounded-t-[20px] outline-none border border-fk-line bg-fk-surface px-5 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-fk-raised animate-[cookie-in_0.24s_cubic-bezier(0.16,1,0.3,1)_both] motion-reduce:animate-none sm:max-w-md sm:rounded-fk-card sm:p-6 sm:animate-[chooser-in_0.2s_cubic-bezier(0.16,1,0.3,1)_both]"
      >
        <span aria-hidden className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-fk-line-strong sm:hidden" />
        <div className="flex items-start gap-3.5">
          {tone === 'danger' && (
            <span aria-hidden className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold leading-snug text-fk-ink">{title}</h2>
            {description && <p id={descriptionId} className="mt-1.5 text-[15px] leading-relaxed text-fk-body sm:text-sm">{description}</p>}
          </div>
        </div>

        <form
          onSubmit={event => { event.preventDefault(); accept() }}
          className="mt-5"
        >
          {request.kind === 'text' && (
            <div className="mb-5">
              <input
                ref={inputRef}
                value={value}
                readOnly={request.options.copy}
                onChange={event => setValue(event.target.value)}
                onFocus={event => event.target.select()}
                aria-label={request.options.label ?? title}
                className="block w-full rounded-fk-control border border-fk-line-strong bg-fk-surface px-3 py-2.5 text-base text-fk-ink focus:border-fk-accent focus:outline-none focus:ring-2 focus:ring-fk-accent/30 sm:text-sm"
              />
              {copyFailed && <p role="status" className="mt-2 text-sm text-fk-muted">{t('dialog.copyManually')}</p>}
            </div>
          )}
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            {cancelLabel && (
              <button ref={cancelRef} type="button" onClick={cancel} className={cancelClass} data-testid="confirm-dialog-cancel">
                {cancelLabel}
              </button>
            )}
            <button ref={confirmRef} type="submit" className={cn(confirmClass[tone])} data-testid="confirm-dialog-confirm">
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
