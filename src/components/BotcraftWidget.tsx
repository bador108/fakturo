'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { X, Send, Loader2 } from 'lucide-react'
import { FakturoAvatar } from '@/components/assistant/FakturoAvatar'
import styles from './BotcraftWidget.module.css'

const BOTCRAFT_API = 'https://botcraft.vercel.app/api/chat'
const BOTCRAFT_PUBLIC_API = 'https://botcraft.vercel.app/api/public/chatbots'
const WELCOME = 'Ahoj! Jsem Faktík, tvůj parťák z Faktura. S čím ti dnes pomůžu?'
const DEFAULT_QUESTION = 'Jak vystavit fakturu?'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Props {
  botId: string
}

function AvatarIcon({ size }: { size: number }) {
  return <Image src="/assistant/faktik.svg" alt="" width={size} height={size} />
}

export function BotcraftWidget({ botId }: Props) {
  const [open, setOpen] = useState(false)
  const [suggestedQuestions, setSuggestedQuestions] = useState([DEFAULT_QUESTION])
  const [messages, setMessages] = useState<Message[]>([{ role: 'assistant', content: WELCOME }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`${BOTCRAFT_PUBLIC_API}/${botId}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!Array.isArray(data?.suggested_questions) || controller.signal.aborted) return
        const questions: string[] = data.suggested_questions.filter(
          (question: unknown): question is string => typeof question === 'string' && !!question.trim()
        )
        setSuggestedQuestions(Array.from(new Set([DEFAULT_QUESTION, ...questions])).slice(0, 4))
      })
      .catch(() => { /* The reference greeting and question also work without remote settings. */ })
    return () => controller.abort()
  }, [botId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (open && !loading) inputRef.current?.focus()
  }, [open, loading])

  function close() {
    setOpen(false)
    launcherRef.current?.focus({ preventScroll: true })
  }

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    const newMessages: Message[] = [...messages, { role: 'user', content: text }]
    setMessages([...newMessages, { role: 'assistant', content: '' }])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch(BOTCRAFT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botId, messages: newMessages, domain: window.location.hostname }),
      })
      if (!response.ok || !response.body) {
        setMessages(previous => [...previous.slice(0, -1), { role: 'assistant', content: 'Něco se pokazilo. Zkus to znovu.' }])
        return
      }
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let full = ''
      while (true) {
        const { done, value } = await reader.read()
        full += decoder.decode(value, { stream: !done })
        setMessages(previous => [...previous.slice(0, -1), { role: 'assistant', content: full }])
        if (done) break
      }
    } catch {
      setMessages(previous => [...previous.slice(0, -1), { role: 'assistant', content: 'Připojení se nepovedlo. Zkus to znovu.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        onClick={() => open ? close() : setOpen(true)}
        aria-label={open ? 'Zavřít Faktíka' : 'Otevřít Faktíka'}
        aria-expanded={open}
        aria-controls="fakturo-ai-panel"
        className={styles.launcher}
      >
        {open ? <X size={26} /> : <AvatarIcon size={48} />}
      </button>

      {open && (
        <div
          id="fakturo-ai-panel"
          role="dialog"
          aria-labelledby="faktik-name"
          className={styles.panel}
          onKeyDown={event => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              close()
            }
          }}
        >
          <div className={styles.header}>
            <div className={styles.headerIcon}><AvatarIcon size={34} /></div>
            <div>
              <p id="faktik-name" className={styles.name}>Faktík</p>
              <p className={styles.subtitle}>Tvůj parťák z Faktura</p>
            </div>
            <button type="button" onClick={close} aria-label="Zavřít Faktíka" className={styles.close}>
              <X size={18} />
            </button>
          </div>

          <div className={styles.avatarStage}>
            <div className={styles.panelAvatar}>
              <FakturoAvatar animation={loading ? 'thinking' : 'idle'} />
            </div>
            <p className={styles.motto}>Méně papírování. Více času pro tebe.</p>
          </div>

          <div className={styles.messages} aria-live="polite" aria-busy={loading}>
            {messages.map((message, index) => (
              <div key={index} className={`${styles.messageRow} ${message.role === 'user' ? styles.userRow : ''}`}>
                {message.role === 'assistant' && <div className={styles.messageIcon}><AvatarIcon size={26} /></div>}
                <div className={`${styles.bubble} ${message.role === 'user' ? styles.userBubble : ''}`}>
                  {message.content || (loading && index === messages.length - 1 ? (
                    <span className="flex items-center gap-1" role="status" aria-label="Faktík přemýšlí">
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                  ) : '')}
                </div>
              </div>
            ))}

            {messages.length === 1 && !loading && (
              <div className={styles.questions}>
                {suggestedQuestions.map(question => (
                  <button key={question} type="button" className={styles.question} onClick={() => {
                    setInput(question)
                    inputRef.current?.focus()
                  }}>{question}</button>
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className={styles.composer}>
            <div className={styles.inputRow}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={event => setInput(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) send()
                }}
                placeholder="Napiš mi…"
                aria-label="Zpráva pro Faktíka"
                disabled={loading}
                className={styles.input}
              />
              <button type="button" onClick={send} aria-label="Odeslat zprávu" disabled={!input.trim() || loading} className={styles.send}>
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
            <a className={styles.credit} href="https://github.com/smontlouis/bible-strong-avatar-lab" target="_blank" rel="noreferrer">Avatar Lab · AGPL 3.0</a>
          </div>
        </div>
      )}
    </>
  )
}
