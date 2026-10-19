'use client'

import { useEffect, useRef, useState } from 'react'
import { taskCopy } from '@/lib/assistant/task-copy'
import type { TaskConfirmation } from '@/lib/assistant/tasks'
import type { AssistantLocale, Citation } from '@/lib/assistant/types'
import styles from '../BotcraftWidget.module.css'
import type { ConversationSession } from '@/lib/assistant/session'

export function TaskConfirmationCard({ confirmation, locale, session, onDone }: { confirmation: TaskConfirmation; locale: AssistantLocale; session: ConversationSession; onDone: (action?: Citation) => void }) {
  const copy = taskCopy(locale)
  const [state, setState] = useState<'pending' | 'working' | 'done' | 'cancelled' | 'failed'>('pending')
  const [message, setMessage] = useState('')
  const submitted = useRef(false)
  const owner = useRef(session.lease())
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  async function confirm() {
    if (state !== 'pending' || submitted.current) return
    submitted.current = true
    setState('working')
    try {
      await session.refresh()
      if (!alive.current || !owner.current || !session.matches(owner.current)) return
      const response = await fetch('/api/assistant/execute', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: confirmation.token }) })
      const result = await response.json()
      await session.refresh()
      if (!session.matches(owner.current)) return
      if (!response.ok || result.ok !== true) {
        if (alive.current) { setMessage(['TASK_USED', 'TASK_EXPIRED', 'TARGET_CHANGED'].includes(result.code) ? copy.expired : copy.failed); setState('failed') }
        return
      }
      let action: Citation | undefined
      try { if (typeof result.action?.title === 'string' && new URL(result.action.url).origin === 'https://fakturo.online') action = result.action } catch { /* No arbitrary redirects. */ }
      if (alive.current) setState('done')
      onDone(action)
    } catch { if (alive.current && owner.current && session.matches(owner.current)) { setMessage(copy.failed); setState('failed') } }
  }
  return <div className={styles.draftCard}>
    <strong>{confirmation.title}</strong>
    {confirmation.lines.map((line, index) => <div key={index} className="break-words">{line}</div>)}
    {state === 'pending' && <><p>{copy.review}</p><div className="flex flex-wrap gap-2">
      <button type="button" className={styles.question} onClick={confirm}>{copy.confirm}</button>
      <button type="button" className={styles.question} onClick={() => { if (!submitted.current) { submitted.current = true; setState('cancelled') } }}>{copy.cancel}</button>
    </div></>}
    {state === 'working' && <p role="status">…</p>}
    {state === 'done' && <p role="status">✓ {copy.done}</p>}
    {state === 'cancelled' && <p>{copy.cancelled}</p>}
    {state === 'failed' && <p role="alert">{message}</p>}
  </div>
}
