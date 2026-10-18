'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import type { AvatarController } from '@bible-strong/avatar-web'
import definition from './faktik.avatar.json'
import styles from './FakturoAvatar.module.css'

export type AvatarAnimation = 'idle' | 'listening' | 'thinking'

interface Props {
  animation?: AvatarAnimation
}

/** Original Cloudee geometry, with Faktík's name and reference colors. */
export function FakturoAvatar({ animation = 'idle' }: Props) {
  const hostRef = useRef<HTMLSpanElement>(null)
  const controllerRef = useRef<AvatarController | null>(null)
  const animationRef = useRef(animation)

  useEffect(() => {
    animationRef.current = animation
    controllerRef.current?.play(animation)
  }, [animation])

  useEffect(() => {
    let cancelled = false

    // The DOM renderer works with the app's existing React 18 and stays off the server.
    import('@bible-strong/avatar-web').then(({ createAvatar }) => {
      if (cancelled || !hostRef.current) return
      controllerRef.current = createAvatar(hostRef.current, {
        definition,
        defaultAnimation: animationRef.current,
        size: '100%',
        ariaLabel: 'Faktík, tvůj parťák z Faktura',
      })
    }).catch(error => {
      // Keep the static original model visible if the lazy runtime fails to load.
      console.error('Fakturo avatar could not start:', error)
    })

    return () => {
      cancelled = true
      controllerRef.current?.destroy()
      controllerRef.current = null
    }
  }, [])

  return (
    <span className={styles.avatar} aria-hidden="true">
      <Image className={styles.fallback} src="/assistant/faktik.svg" alt="" width={152} height={152} />
      <span ref={hostRef} className={styles.runtime} />
    </span>
  )
}
