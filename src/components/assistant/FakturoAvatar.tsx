'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import type { AvatarController } from '@bible-strong/avatar-web'
import { useMediaQuery } from '@/lib/useMediaQuery'
import definition from './faktik.avatar.json'
import styles from './FakturoAvatar.module.css'

export type AvatarAnimation = 'idle' | 'listening' | 'thinking'

interface Props {
  animation?: AvatarAnimation
  animated?: boolean
}

/** Original Cloudee geometry, with Faktík's name and reference colors. */
export function FakturoAvatar({ animation = 'idle', animated = true }: Props) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const hostRef = useRef<HTMLSpanElement>(null)
  const controllerRef = useRef<AvatarController | null>(null)
  const animationRef = useRef(animation)

  useEffect(() => {
    animationRef.current = animation
    controllerRef.current?.play(animation)
  }, [animation])

  useEffect(() => {
    if (!animated || reducedMotion !== false) return
    let cancelled = false

    // The DOM renderer works with the app's existing React 18 and stays off the server.
    import('@bible-strong/avatar-web').then(({ createAvatar }) => {
      if (cancelled || !hostRef.current) return
      controllerRef.current = createAvatar(hostRef.current, {
        definition,
        defaultAnimation: animationRef.current === 'idle' ? 'greeting' : animationRef.current,
        size: '100%',
        ariaLabel: 'Faktík, tvůj parťák z Faktura',
        onAnimationEnd: name => {
          if (name !== 'greeting') return
          // Resume after the renderer finishes its frame, without starting a second RAF loop.
          queueMicrotask(() => {
            if (!cancelled && controllerRef.current?.getState().status === 'stopped') {
              controllerRef.current.play(animationRef.current)
            }
          })
        },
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
  }, [animated, reducedMotion])

  return (
    <span className={`${styles.avatar} ${animated && reducedMotion === false ? styles.animated : ''}`} aria-hidden="true" data-animation={animated && reducedMotion === false ? animation : 'static'}>
      <Image className={styles.fallback} src="/assistant/faktik.svg" alt="Faktík, asistent Fakturo" width={152} height={152} />
      <span ref={hostRef} className={styles.runtime} />
    </span>
  )
}
