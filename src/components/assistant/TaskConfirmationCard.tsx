'use client'

import { useEffect, useRef, useState } from 'react'
import { taskCopy } from '@/lib/assistant/task-copy'
import type { TaskConfirmation } from '@/lib/assistant/tasks'
import type { AssistantLocale, Citation } from '@/lib/assistant/types'
import styles from '../BotcraftWidget.module.css'
import type { ConversationSession } from '@/lib/assistant/session'
import type { ConfirmationState } from '@/lib/assistant/chat-memory'

export function TaskConfirmationCard({ confirmation, locale, session, initialState = 'pending', onStateChange, onDone }: { confirmation: TaskConfirmation; locale: AssistantLocale; session: ConversationSession; initialState?: ConfirmationState; onStateChange?: (state: ConfirmationState) => void; onDone: (action?: Citation) => void }) {
  const copy = taskCopy(locale)
  const [state, setState] = useState<ConfirmationState>(initialState)
  const submitted = useRef(initialState !== 'pending')
  const owner = useRef(session.lease())
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => { setState(initialState); if (initialState !== 'pending') submitted.current = true }, [initialState])
  function change(next: ConfirmationState) {
    if (alive.current) setState(next)
    onStateChange?.(next)
  }
  async function confirm() {
    if (state !== 'pending' || submitted.current) return
    submitted.current = true
    change('working')
    try {
      await session.refresh()
      if (!alive.current || !owner.current || !session.matches(owner.current)) { change('failed'); return }
      const response = await fetch('/api/assistant/execute', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: confirmation.token }) })
      const result = await response.json()
      await session.refresh()
      if (!session.matches(owner.current)) { change('failed'); return }
      if (!response.ok || result.ok !== true) {
        change(['TASK_USED', 'TASK_EXPIRED', 'TARGET_CHANGED'].includes(result.code) ? 'expired' : 'failed')
        return
      }
      let action: Citation | undefined
      try { if (typeof result.action?.title === 'string' && new URL(result.action.url).origin === 'https://fakturo.online') action = result.action } catch { /* No arbitrary redirects. */ }
      if (alive.current) setState('done')
      onDone(action)
    } catch { change('failed') }
  }
  return <div className={styles.draftCard}>
    <strong>{confirmation.title}</strong>
    {confirmation.lines.map((line, index) => <div key={index} className="break-words">{line}</div>)}
    {state === 'pending' && <><p>{copy.review}</p><div className="flex flex-wrap gap-2">
      <button type="button" className={styles.question} onClick={confirm}>{copy.confirm}</button>
      <button type="button" className={styles.question} onClick={() => { if (!submitted.current) { submitted.current = true; change('cancelled') } }}>{copy.cancel}</button>
    </div></>}
    {state === 'working' && <p role="status">…</p>}
    {state === 'done' && <p role="status">✓ {copy.done}</p>}
    {state === 'cancelled' && <p>{copy.cancelled}</p>}
    {state === 'failed' && <p role="alert">{copy.failed}</p>}
    {state === 'expired' && <p role="alert">{copy.expired}</p>}
  </div>
}
