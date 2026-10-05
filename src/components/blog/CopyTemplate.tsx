'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

// Vzor textu (upomínka apod.) s tlačítkem pro zkopírování do schránky.
export function CopyTemplate({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Schránka nemusí být dostupná (http, starší prohlížeč) — text jde označit ručně
    }
  }

  return (
    <figure style={{ margin: '0 0 28px', border: '1px solid #ececef', borderRadius: 14, overflow: 'hidden' }}>
      <figcaption
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 16px 12px 20px', background: '#fafafa', borderBottom: '1px solid #ececef' }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: '#0c0c0e' }}>{title}</span>
        <button
          type="button"
          onClick={copy}
          className="transition active:scale-[0.98]"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: '#15803d', background: '#fff', border: '1px solid #ececef', borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Zkopírováno' : 'Kopírovat'}
        </button>
      </figcaption>
      <pre style={{ margin: 0, padding: '18px 20px', whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 16, lineHeight: 1.7, color: '#1f1f23' }}>{text}</pre>
    </figure>
  )
}
