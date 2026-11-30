import Image from 'next/image'

// Skutečný snímek z appky (smyšlená data) s popiskem. next/image načítá líně, mimo první obrazovku.
export function AppScreenshot({ src, width, height, alt, caption, maxWidth = 712 }: { src: string; width: number; height: number; alt: string; caption: string; maxWidth?: number }) {
  return (
    <figure style={{ margin: '8px 0 32px' }}>
      <div style={{ border: '1px solid #ececef', borderRadius: 14, overflow: 'hidden', background: '#fff' }}>
        <Image src={src} width={width} height={height} alt={alt} sizes={`(max-width: ${maxWidth + 48}px) 100vw, ${maxWidth}px`} style={{ width: '100%', height: 'auto', display: 'block' }} />
      </div>
      <figcaption style={{ marginTop: 12, fontSize: 14, lineHeight: 1.6, color: '#6b7280' }}>{caption}</figcaption>
    </figure>
  )
}
