'use client'
import { usePathname } from 'next/navigation'
import { BotcraftWidget } from '@/components/BotcraftWidget'
import type { AssistantLocale } from '@/lib/assistant/types'
export function FaktikMount({ locale }: { locale: AssistantLocale }) {
 const pathname = usePathname()
 const route = pathname.split('/').filter(Boolean).filter((part,index)=>!(index===0&&part===locale))[0] ?? ''
 if(['f','ucetni','sign-in','sign-up','desktop'].includes(route))return null
 const inApp=['dashboard','invoices','clients','expenses','dane','finance','recurring','settings','zpravy','import','checkout'].includes(route)
 return <BotcraftWidget locale={locale} inApp={inApp} page={route} />
}
