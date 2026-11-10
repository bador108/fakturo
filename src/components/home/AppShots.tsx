'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { BrowserFrame, SHOTS } from './ProductShots'
import { FK, FK_RADIUS } from '@/lib/design/tokens'

type Shot = 'dashboard' | 'invoices' | 'editor'
const ORDER: Shot[] = ['dashboard', 'invoices', 'editor']
const INTERVAL = 5000

// Snímky skutečné aplikace v rámečku prohlížeče. Přepínají se samy po 5 s, ale jen když je ukázka
// vidět, okno je aktivní a člověk na ni nemíří myší ani klávesnicí. S prefers-reduced-motion se samy
// nepřepínají. Všechny tři obrázky leží na sobě v boxu s pevným poměrem stran 16 : 10, takže přepnutí
// nemění výšku stránky (žádný CLS); prolínají se jen průhledností.
export function AppShots({ labels, alts }: { labels: Record<Shot, string>; alts: Record<Shot, string> }) {
  const [active, setActive] = useState<Shot>('dashboard')
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (paused || !visible || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setActive(a => ORDER[(ORDER.indexOf(a) + 1) % ORDER.length])
    }, INTERVAL)
    return () => window.clearInterval(id)
  }, [paused, visible])

  return (
    <div ref={box} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div role="tablist" aria-label={labels.dashboard + ', ' + labels.invoices + ', ' + labels.editor} style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
        {ORDER.map(id => (
          <button key={id} type="button" role="tab" aria-selected={active === id} aria-controls={`app-shot-${id}`} id={`app-shot-tab-${id}`}
            onClick={() => setActive(id)} className="fk-btn fk-tab"
            style={{ fontSize: 14, fontWeight: 600, padding: '8px 14px', borderRadius: FK_RADIUS.control, border: `1px solid ${active === id ? FK.ink : FK.lineStrong}`, background: active === id ? FK.ink : 'transparent', color: active === id ? FK.surface : FK.ink2, cursor: 'pointer' }}>
            {labels[id]}
          </button>
        ))}
      </div>
      <BrowserFrame path={SHOTS[active].path}>
        {/* Na mobilu výřez 4 : 3 bez postranního menu (jinak by byl text nečitelně malý), na desktopu celý snímek 16 : 10. */}
        <div className="aspect-[4/3] md:aspect-[16/10]" style={{ position: 'relative', background: FK.canvas }}>
          {ORDER.map(id => (
            <div key={id} id={`app-shot-${id}`} role="tabpanel" aria-labelledby={`app-shot-tab-${id}`} aria-hidden={active !== id}
              className="fk-crossfade" style={{ position: 'absolute', inset: 0, opacity: active === id ? 1 : 0 }}>
              <Image src={SHOTS[id].src} width={SHOTS[id].width} height={SHOTS[id].height} alt={alts[id]} sizes="(min-width: 1180px) 1116px, 100vw"
                className="object-cover object-right-top md:object-left-top" style={{ display: 'block', width: '100%', height: '100%' }} />
            </div>
          ))}
        </div>
      </BrowserFrame>
    </div>
  )
}
