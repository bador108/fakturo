'use client'

import { UserButton, useUser } from '@clerk/nextjs'
import { useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { NotificationBell } from '@/components/NotificationBell'
import { getAccountAvatarAppearance } from '@/lib/account-avatar'

// compact = do horní lišty na mobilu: jen zvonek a avatar, bez jména a oddělovače.
export function TopbarAccount({ planLabel, compact = false }: { planLabel: string; compact?: boolean }) {
  const { user } = useUser()
  const t = useTranslations('common')
  const avatarAppearance = useMemo(
    () => getAccountAvatarAppearance(user?.id, user?.hasImage, compact),
    [user?.id, user?.hasImage, compact],
  )

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <NotificationBell />
        <UserButton appearance={avatarAppearance} />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <NotificationBell />
      <div className="h-6 w-px bg-slate-200" />
      <UserButton appearance={avatarAppearance} />
      <div className="hidden sm:block leading-tight">
        <p className="text-sm font-semibold text-slate-800 truncate max-w-[140px]">
          {user?.firstName ?? user?.primaryEmailAddress?.emailAddress ?? t('account')}
        </p>
        <p className="text-xs text-slate-400">{planLabel}</p>
      </div>
    </div>
  )
}
