'use client'

import { UserButton, useUser } from '@clerk/nextjs'
import { useTranslations } from 'next-intl'
import { NotificationBell } from '@/components/NotificationBell'

// compact = do horní lišty na mobilu: jen zvonek a avatar, bez jména a oddělovače.
export function TopbarAccount({ planLabel, compact = false }: { planLabel: string; compact?: boolean }) {
  const { user } = useUser()
  const t = useTranslations('common')

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <NotificationBell />
        <UserButton appearance={{ elements: { avatarBox: 'h-7 w-7' } }} />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <NotificationBell />
      <div className="h-6 w-px bg-slate-200" />
      <UserButton appearance={{ elements: { avatarBox: 'h-8 w-8' } }} />
      <div className="hidden sm:block leading-tight">
        <p className="text-sm font-semibold text-slate-800 truncate max-w-[140px]">
          {user?.firstName ?? user?.primaryEmailAddress?.emailAddress ?? t('account')}
        </p>
        <p className="text-xs text-slate-400">{planLabel}</p>
      </div>
    </div>
  )
}
