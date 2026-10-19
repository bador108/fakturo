'use client'

import { useRef } from 'react'
import { useTranslations } from 'next-intl'
import { Mail, MessageCircle } from 'lucide-react'
import styles from '../BotcraftWidget.module.css'

export type FaktikView = 'chat' | 'support'
const views: FaktikView[] = ['chat', 'support']

export function FaktikTabs({ active, onChange }: { active: FaktikView; onChange: (view: FaktikView) => void }) {
  const t = useTranslations('support')
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  return (
    <div role="tablist" aria-label={t('title')} className={styles.tabs}>
      {views.map((view, index) => (
        <button key={view} ref={element => { buttons.current[index] = element }} type="button" role="tab"
          id={`faktik-${view}-tab`} aria-controls={`faktik-${view}-view`} aria-selected={active === view}
          tabIndex={active === view ? 0 : -1} autoFocus={active === 'support' && view === 'support'}
          onClick={() => onChange(view)} className={styles.tab}
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? views.length - 1 : (index + 1) % views.length
            onChange(views[next])
            buttons.current[next]?.focus()
          }}>
          {view === 'chat' ? <MessageCircle size={14} /> : <Mail size={14} />}
          {view === 'chat' ? 'Faktík' : t('title')}
        </button>
      ))}
    </div>
  )
}
