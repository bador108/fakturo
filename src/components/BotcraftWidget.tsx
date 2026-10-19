'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Send, Loader2, RotateCcw } from 'lucide-react'
import { FakturoAvatar } from './assistant/FakturoAvatar'
import { FaktikTabs, type FaktikView } from './assistant/FaktikTabs'
import { SupportPanel } from './assistant/SupportPanel'
import { TaskConfirmationCard } from './assistant/TaskConfirmationCard'
import { useMediaQuery } from '@/lib/useMediaQuery'
import styles from './BotcraftWidget.module.css'
import { assistantCopy, assistantErrorMessage } from '@/lib/assistant/copy'
import { DRAFT_EVENT, parseInvoiceDraft, savePendingDraft } from '@/lib/assistant/draft'
import type { AssistantLocale, InvoiceDraft, Citation } from '@/lib/assistant/types'
import { taskCopy } from '@/lib/assistant/task-copy'
import type { TaskConfirmation } from '@/lib/assistant/tasks'
import { conversationHistory } from '@/lib/assistant/conversation'
import { ConversationSession, readConversationScope, type ConversationSessionStatus } from '@/lib/assistant/session'

import { CHAT_MAX_MESSAGES, CHAT_MEMORY_TTL, clearChatMemory, loadChatMemory, newChatMessage, saveChatMemory, type ChatMessage as Message, type ConfirmationState } from '@/lib/assistant/chat-memory'
import { memoryCopy } from '@/lib/assistant/memory-copy'
import { FAKTIK_ONBOARDING_EVENT, onboardingStepFromEvent, type OnboardingStep } from '@/lib/onboarding'
import { onboardingCopy } from '@/lib/onboarding-copy'

interface Props {
  botId?: string
  locale?: AssistantLocale
  inApp?: boolean
}

export function BotcraftWidget({ locale = 'cs', inApp = false }: Props) {
  const copy = assistantCopy(locale)
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)') !== false
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<FaktikView>('chat')
  const [suggestedQuestions, setSuggestedQuestions] = useState([copy.question, copy.pricingQuestion, copy.helpQuestion])
  const [messages, setMessagesState] = useState<Message[]>(() => [newChatMessage('assistant', copy.welcome)])
  const setMessages = useCallback((update: Message[] | ((previous: Message[]) => Message[])) => setMessagesState(previous => (typeof update === 'function' ? update(previous) : update).slice(-CHAT_MAX_MESSAGES)), [])
  const [input, setInput] = useState('')
  const composerValue = useRef(input)
  composerValue.current = input
  const pendingOnboarding = useRef<OnboardingStep | null>(null)
  const [loading, setLoading] = useState(false)
  const [sessionStatus, setSessionStatus] = useState<ConversationSessionStatus>('unverified')
  const messagesRef = useRef(messages)
  messagesRef.current = messages
  const currentRequest = useRef(0)
  const sendInFlight = useRef(false)
  const memory = useRef<{ hydrated: boolean; scope: string | null; activityAt: number }>({ hydrated: false, scope: null, activityAt: 0 })
  const requestAbort = useRef<AbortController | null>(null)
  const mounted = useRef(true)
  const welcome = useRef(copy.welcome)
  welcome.current = copy.welcome
  const sessionRef = useRef<ConversationSession | null>(null)
  const resetVisible = useRef(() => {})
  resetVisible.current = () => {
    currentRequest.current++
    requestAbort.current?.abort()
    sendInFlight.current = false
    if (!mounted.current) return
    const initial = [newChatMessage('assistant', welcome.current)]
    messagesRef.current = initial
    setMessages(initial)
    setInput('')
    composerValue.current = ''
    setLoading(false)
  }
  if (!sessionRef.current) sessionRef.current = new ConversationSession(readConversationScope, reason => {
    if (reason !== 'unavailable') clearChatMemory()
    memory.current.hydrated = false
    resetVisible.current()
  }, status => {
    if (!mounted.current) return
    const lease = sessionRef.current?.lease()
    if (status === 'ready' && lease) {
      const now = Date.now()
      if (!memory.current.hydrated || memory.current.scope !== lease.scope) {
        const cached = loadChatMemory(lease.scope, now)
        memory.current = { hydrated: true, scope: lease.scope, activityAt: cached?.activityAt ?? now }
        if (cached) {
          const restored = cached.messages.length ? cached.messages : [newChatMessage('assistant', welcome.current)]
          messagesRef.current = restored
          setMessages(restored)
          setInput(cached.input)
          composerValue.current = cached.input
        }
      } else if (now - memory.current.activityAt >= CHAT_MEMORY_TTL) {
        clearChatMemory()
        memory.current.activityAt = now
        resetVisible.current()
      }
    }
    setSessionStatus(status)
  })
  const session = sessionRef.current
  const bottomRef = useRef<HTMLDivElement>(null)
  const lastReplyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setSuggestedQuestions([copy.question, copy.pricingQuestion, copy.helpQuestion])
  }, [copy.question, copy.pricingQuestion, copy.helpQuestion])

  useEffect(() => { if (!inApp) setView('chat') }, [inApp])

  useEffect(() => {
    if (!inApp) return
    const showGuide = (event: Event) => {
      const step = onboardingStepFromEvent((event as CustomEvent<unknown>).detail)
      if (!step) return
      pendingOnboarding.current = step
      setView('chat')
      session.invalidate()
      setOpen(true)
      void session.refresh()
    }
    window.addEventListener(FAKTIK_ONBOARDING_EVENT, showGuide)
    return () => window.removeEventListener(FAKTIK_ONBOARDING_EVENT, showGuide)
  }, [inApp, session])

  useEffect(() => {
    const step = pendingOnboarding.current
    if (!step || !open || sessionStatus !== 'ready') return
    pendingOnboarding.current = null
    // The dashboard sends a fixed intent, never customer data. Wait for fresh
    // account verification and preserve any restored/unsent work in the chat.
    if (!session.lease()?.scope || sendInFlight.current || composerValue.current.trim()) return
    const content = onboardingCopy(locale).guide[step]
    const prefix = locale === 'cs' ? '' : `/${locale}`
    touchMemory()
    setMessages(previous => previous.at(-1)?.content === content ? previous : [...previous, newChatMessage('assistant', content, step === 'supplier' ? { actions: [{ title: onboardingCopy(locale).supplierAction, url: `https://fakturo.online${prefix}/settings#dodavatel` }] } : {})])
    inputRef.current?.focus()
  }, [locale, open, sessionStatus, session, setMessages])

  useEffect(() => {
    const lease = session.lease()
    if (lease && memory.current.hydrated && memory.current.scope === lease.scope) saveChatMemory(lease.scope, { messages, input, activityAt: memory.current.activityAt })
  }, [messages, input, sessionStatus, session])

  function touchMemory() { if (memory.current.hydrated) memory.current.activityAt = Date.now() }

  function newConversation() {
    clearChatMemory()
    memory.current.activityAt = Date.now()
    resetVisible.current()
  }

  useEffect(() => {
    mounted.current = true
    const requestEpoch = currentRequest
    return () => { mounted.current = false; requestEpoch.current++; requestAbort.current?.abort(); session.invalidate() }
  }, [session])

  useEffect(() => {
    if (!open) return
    session.invalidate()
    void session.refresh()
    const verify = () => { if (document.visibilityState !== 'hidden') void session.refresh() }
    const visibility = () => { session.invalidate(); verify() }
    const hide = () => session.invalidate()
    window.addEventListener('focus', verify)
    window.addEventListener('blur', hide)
    window.addEventListener('pageshow', verify)
    document.addEventListener('visibilitychange', visibility)
    const timer = window.setInterval(verify, 15000)
    return () => {
      window.removeEventListener('focus', verify)
      window.removeEventListener('blur', hide)
      window.removeEventListener('pageshow', verify)
      document.removeEventListener('visibilitychange', visibility)
      window.clearInterval(timer)
    }
  }, [open, session])

  useEffect(() => {
    if (view !== 'chat') return
    if (!loading && messages.at(-1)?.role === 'assistant' && messages.at(-1)?.content) lastReplyRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' })
    else bottomRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [messages, loading, reducedMotion, view])

  useEffect(() => {
    if (open && !loading && !inputRef.current?.closest('[hidden]')) inputRef.current?.focus()
  }, [open, loading])

  function close() {
    setOpen(false)
    launcherRef.current?.focus({ preventScroll: true })
  }

  function openChat() {
    session.invalidate()
    setOpen(true)
  }

  async function send() {
    const text = input.trim()
    if (!text || loading || sendInFlight.current) return
    sendInFlight.current = true
    touchMemory()
    const request = ++currentRequest.current
    const generation = session.generation
    setLoading(true)
    let replyId: string | undefined
    try {
      // Check cookies again before forwarding any conversation. A change of account clears it.
      const lease = await session.refresh()
      if (!lease || lease.generation !== generation || request !== currentRequest.current) return
      const newMessages = [...messagesRef.current, newChatMessage('user', text)]
      const placeholder = newChatMessage('assistant', '')
      replyId = placeholder.id
      setMessages([...newMessages, placeholder])
      setInput('')
      const controller = new AbortController()
      requestAbort.current = controller
      const response = await fetch('/api/assistant/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-faktik-conversation-scope': lease.scope ?? 'anonymous' },
        body: JSON.stringify({ locale, messages: conversationHistory(newMessages) }),
        signal: controller.signal,
      })
      const result = await response.json()
      if (request !== currentRequest.current || !mounted.current) return
      if (result.code === 'SESSION_CHANGED') { session.forget(); await session.refresh(); return }
      await session.refresh()
      if (request !== currentRequest.current || !session.matches(lease) || !mounted.current) return
      if (!response.ok) {
        const message = assistantErrorMessage(locale, result.code)
        setMessages(previous => previous.map(item => item.id === replyId ? { ...item, content: message, failed: true } : item))
        return
      }
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error('Invalid assistant response')
      const citations: Citation[] = Array.isArray(result.citations) ? result.citations.filter((item: Citation) => {
        try { return typeof item.title === 'string' && new URL(item.url).protocol === 'https:' } catch { return false }
      }).slice(0,6) : []
      const draft = parseInvoiceDraft(result.draft) ?? undefined
      const candidate = result.confirmation
      const confirmation: TaskConfirmation | undefined = candidate && typeof candidate.token === 'string' && candidate.token.length <= 32000 && typeof candidate.title === 'string' && candidate.title.length <= 200 && Array.isArray(candidate.lines) && candidate.lines.length <= 60 && candidate.lines.every((line: unknown) => typeof line === 'string' && line.length <= 1200) ? candidate : undefined
      const actions: Citation[] = Array.isArray(result.actions) ? result.actions.filter((item: Citation) => {
        try { const url = new URL(item.url); return typeof item.title === 'string' && url.origin === 'https://fakturo.online' && !url.username && !url.password } catch { return false }
      }).slice(0,3) : []
      const draftScope = typeof result.draftScope === 'string' && /^[a-f0-9]{64}$/.test(result.draftScope) ? result.draftScope : undefined
      setMessages(previous => previous.map(item => item.id === replyId ? { ...item, content: result.answer, citations, actions, draft, confirmation, confirmationState: confirmation ? 'pending' : undefined, draftInAccount: result.draftInAccount === true, draftScope } : item))
    } catch {
      if (request === currentRequest.current && mounted.current && session.lease()) setMessages(previous => previous.map(item => item.id === replyId ? { ...item, content: copy.error, failed: true } : item))
    } finally {
      if (request === currentRequest.current && mounted.current) { sendInFlight.current = false; setLoading(false) }
    }
  }

  function reviewDraft(draft: InvoiceDraft, inAccount = false, scope?: string) {
    const event = new CustomEvent(DRAFT_EVENT, { detail: { ...draft, assistant_scope: scope }, cancelable: true })
    // An editable invoice/generator consumes the event only after the user clicks Review.
    const destination = inAccount ? '/invoices/new' : '/generator'
    if (window.location.pathname.endsWith(destination) && !window.dispatchEvent(event)) { close(); return }
    try {
      savePendingDraft(draft, scope)
      window.location.assign(`${locale === 'cs' ? '' : `/${locale}`}${destination}?faktikDraft=1`)
    } catch {
      setMessages(previous => [...previous, newChatMessage('assistant', copy.draftError)])
    }
  }

  return (
    <div className={inApp ? styles.appWidget : undefined}>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => open ? close() : openChat()}
        aria-label={open ? copy.close : copy.open}
        aria-expanded={open}
        aria-controls="fakturo-ai-panel"
        className={styles.launcher}
      >
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={open ? 'close' : 'faktik'}
            className={styles.launcherFace}
            initial={{ opacity: 0, rotate: reducedMotion ? 0 : -25, scale: reducedMotion ? 1 : 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: reducedMotion ? 0 : 25, scale: reducedMotion ? 1 : 0.8 }}
            transition={{ duration: reducedMotion ? 0 : 0.12 }}
          >
            {open ? <X size={20} /> : <FakturoAvatar />}
          </motion.span>
        </AnimatePresence>
      </button>

      <AnimatePresence>
      {open && (
        <motion.div
          id="fakturo-ai-panel"
          role="dialog"
          aria-labelledby="faktik-name"
          className={styles.panel}
          initial={{ opacity: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 18, scale: reducedMotion ? 1 : 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: reducedMotion ? 0 : 12, scale: reducedMotion ? 1 : 0.97, transition: { duration: reducedMotion ? 0 : 0.16 } }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30 }}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              close()
            }
          }}
        >
          <div className={styles.header}>
            <div className={styles.headerIcon}>
              <FakturoAvatar animation={loading ? 'thinking' : input.trim() ? 'listening' : 'idle'} />
            </div>
            <div>
              <p id="faktik-name" className={styles.name}>Faktík</p>
              <p className={styles.subtitle}>{copy.subtitle}</p>
            </div>
            <button type="button" onClick={newConversation} aria-label={memoryCopy(locale).reset} title={memoryCopy(locale).reset} disabled={sessionStatus !== 'ready'} className="ml-auto rounded-full p-2 text-slate-500 hover:bg-white disabled:opacity-40"><RotateCcw size={16} /></button>
            <button type="button" onClick={close} aria-label={copy.close} className={styles.close}>
              <X size={18} />
            </button>
          </div>

          {inApp && <FaktikTabs active={view} onChange={setView} />}
          <div id="faktik-chat-view" role={inApp ? 'tabpanel' : undefined} aria-labelledby={inApp ? 'faktik-chat-tab' : undefined} hidden={view !== 'chat'} className={styles.chatView}>
          <div className={styles.messages} aria-live="polite" aria-busy={loading}>
            {sessionStatus !== 'ready' && <div className={styles.messageRow}><div className={styles.bubble}>{sessionStatus === 'unavailable' ? copy.error : copy.welcome}</div></div>}
            <div hidden={sessionStatus !== 'ready'}>
            {messages.map((message, index) => (
              <div key={message.id} ref={index === messages.length-1 ? lastReplyRef : undefined} className={`${styles.messageRow} ${message.role === 'user' ? styles.userRow : ''}`}>
                {message.role === 'assistant' && (
                  <div className={styles.messageIcon}>
                    <Image className={styles.messagePortrait} src="/assistant/faktik-profile.png" alt="" width={34} height={34} sizes="34px" />
                  </div>
                )}
                <div className={styles.reply}><div className={`${styles.bubble} ${message.role === 'user' ? styles.userBubble : ''}`}>
                  {message.content || (loading && index === messages.length - 1 ? (
                    <span className="flex items-center gap-1" role="status" aria-label={copy.thinking}>
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                  ) : '')}
                </div>
                {!!message.actions?.length && <div className={styles.actions}>
                  {message.actions.map(action => <a className={styles.question} key={action.url} href={action.url}>{action.title}</a>)}
                </div>}
                {!!message.citations?.length && <div className={styles.citations} aria-label={copy.sources}>
                  {message.citations.filter(c => !message.actions?.some(a => a.url === c.url)).map(citation => <a key={citation.url} href={citation.url} target="_blank" rel="noreferrer">{citation.title}</a>)}
                </div>}
                {message.draft && !message.confirmation && <div className={styles.draftCard}>
                  <strong>{copy.draftTitle}</strong><div>{message.draft.client_name}</div>
                  {message.draft.items.map((item, itemIndex) => <div key={itemIndex}>{item.description} · {item.quantity} × {new Intl.NumberFormat(locale,{style:'currency',currency:message.draft!.currency}).format(item.unit_price)}</div>)}
                  <p>{message.savedDraftUrl ? taskCopy(locale).done : copy.reviewNote}</p>
                  <button type="button" className={styles.question} onClick={()=>message.savedDraftUrl ? window.location.assign(message.savedDraftUrl) : reviewDraft(message.draft!,message.draftInAccount,message.draftScope)}>{copy.review}</button>
                </div>}
                {message.confirmation && sessionStatus === 'ready' && <TaskConfirmationCard confirmation={message.confirmation} initialState={message.confirmationState} locale={locale} session={session} onStateChange={state => {
                  if (!mounted.current || !messagesRef.current.some(item => item.id === message.id)) return
                  touchMemory()
                  setMessages(previous => previous.map(item => item.id === message.id ? { ...item, confirmationState: state, confirmation: item.confirmation && state !== 'pending' && state !== 'working' ? { ...item.confirmation, token: '' } : item.confirmation } : item))
                }} onDone={action => {
                  if (!mounted.current) return
                  setMessages(previous => {
                    if (!previous.some(item => item.id === message.id)) return previous
                    return [...previous.map(item => item.id === message.id ? { ...item, completed: true, confirmationState: 'done' as ConfirmationState, confirmation: item.confirmation ? { ...item.confirmation, token: '' } : undefined, ...(item.draft && action && /\/invoices\/[0-9a-f-]{36}$/.test(action.url) ? { savedDraftUrl: action.url } : {}) } : item), newChatMessage('assistant', `${message.confirmation!.title}: ${taskCopy(locale).done}`, { actions: action ? [action] : [] })]
                  })
                }} />}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && sessionStatus === 'ready' && (
              <div className={styles.questions}>
                {suggestedQuestions.map(question => (
                  <button key={question} type="button" className={styles.question} onClick={() => {
                    touchMemory()
                    setInput(question)
                    inputRef.current?.focus()
                  }}>{question}</button>
                ))}
              </div>
            )}
            </div>
            <div ref={bottomRef} />
          </div>

          <div className={styles.composer}>
            <div className={styles.inputRow}>
              <input
                ref={inputRef}
                type="text"
                maxLength={6000}
                value={sessionStatus === 'ready' ? input : ''}
                onChange={event => { touchMemory(); setInput(event.target.value) }}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send()
                }}
                placeholder={copy.placeholder}
                aria-label={copy.input}
                disabled={loading || sessionStatus !== 'ready'}
                className={styles.input}
              />
              <button type="button" onClick={send} aria-label={copy.send} disabled={!input.trim() || loading || sessionStatus !== 'ready'} className={styles.send}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
          </div>
          </div>
          {inApp && <div id="faktik-support-view" role="tabpanel" aria-labelledby="faktik-support-tab" hidden={view !== 'support'} className={styles.supportView}>
            <SupportPanel />
          </div>}
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  )
}
