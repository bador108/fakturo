import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'
import { FK, FK_RADIUS } from '@/lib/design/tokens'

// Skutečné snímky místo ručně kreslené grafiky (public/product):
// - faktura-pdf.webp: první strana PDF z generátoru (lib/invoiceRender + lib/pdfBrowser), vymyšlené údaje;
//   účet CZ00 0000 0000 0012 3456 7890 neexistuje (banka 0000, kontrolní číslice 00), QR nejde zaplatit.
// - app-*.webp: skutečné komponenty aplikace (Sidebar, FinanceDashboardGrid, seznam faktur, InvoiceForm)
//   vykreslené s vymyšlenými daty, bez skutečného účtu.
export const SHOTS = {
  invoice: { src: '/product/faktura-pdf.webp', width: 1000, height: 1014 },
  dashboard: { src: '/product/app-prehled.webp', width: 1600, height: 1000, path: 'fakturo.online/dashboard' },
  invoices: { src: '/product/app-faktury.webp', width: 1600, height: 1000, path: 'fakturo.online/invoices' },
  editor: { src: '/product/app-nova-faktura.webp', width: 1600, height: 1000, path: 'fakturo.online/invoices/new' },
  client: { src: '/product/app-odberatel.webp', width: 708, height: 1135 },
} as const

const frame: CSSProperties = { background: FK.surface, border: `1px solid ${FK.lineStrong}`, borderRadius: FK_RADIUS.doc, overflow: 'hidden' }

// Faktura jako list papíru: jen tenká linka, žádný stín ani sklo. V úvodu má priority (LCP), takže
// se načte hned z HTML a nečeká na JS. Animace při načtení je čistě v CSS (.fk-rise).
export function InvoiceShot({ alt, caption, priority = false, sizes, className }: { alt: string; caption: ReactNode; priority?: boolean; sizes: string; className?: string }) {
  return (
    <figure style={{ margin: 0 }} className={className}>
      <div style={frame}>
        <Image src={SHOTS.invoice.src} width={SHOTS.invoice.width} height={SHOTS.invoice.height} alt={alt} priority={priority} sizes={sizes}
          style={{ display: 'block', width: '100%', height: 'auto' }} />
      </div>
      <figcaption style={{ marginTop: 12, fontSize: 12, lineHeight: 1.5, color: FK.muted }}>{caption}</figcaption>
    </figure>
  )
}

// Rámeček prohlížeče: jedna lišta s adresou a tenká linka. Bez „semaforu“ s tečkami.
export function BrowserFrame({ path, children }: { path: string; children: ReactNode }) {
  return (
    <div style={frame}>
      <div aria-hidden style={{ height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: `1px solid ${FK.line}`, background: FK.sunken, fontSize: 12, color: FK.muted, letterSpacing: '0.01em' }}>
        {path}
      </div>
      {children}
    </div>
  )
}

export function ClientShot({ alt }: { alt: string }) {
  return (
    <div style={{ ...frame, maxWidth: 380, marginInline: 'auto' }}>
      <Image src={SHOTS.client.src} width={SHOTS.client.width} height={SHOTS.client.height} alt={alt} sizes="380px" loading="lazy"
        style={{ display: 'block', width: '100%', height: 'auto' }} />
    </div>
  )
}
