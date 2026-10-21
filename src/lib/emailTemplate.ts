import { escapeHtml as esc } from '@/lib/utils'
import type { Locale } from '@/lib/countries'
import { isInvoiceLogoUrl } from '@/lib/logoSources'

interface BrandedEmailOptions {
  senderName: string
  senderLogoUrl?: string | null
  bodyHtml: string
  locale?: Locale
}

// Podpis v patičce e-mailu v jazyce dodavatele (e-mail jde jeho klientovi).
const TAGLINE: Record<Locale, string> = {
  cs: 'Fakturace pro OSVČ a freelancery.',
  en: 'Invoicing for freelancers and small businesses.',
  de: 'Rechnungen für Selbstständige und Freelancer.',
  fr: 'La facturation pour indépendants et freelances.',
  es: 'Facturación para autónomos y freelancers.',
  it: 'Fatturazione per liberi professionisti e freelance.',
  pl: 'Fakturowanie dla freelancerów i jednoosobowych firm.',
  nl: 'Facturen voor zzp’ers en freelancers.',
  pt: 'Faturação para trabalhadores independentes e freelancers.',
  sk: 'Fakturácia pre SZČO a freelancerov.',
}

/** Společná obálka pro emaily posílané klientům jménem uživatele (faktura, upomínka) — logo dodavatele nahoře, pokud ho má, jinak jen jméno. */
export function renderBrandedEmail({ senderName, senderLogoUrl, bodyHtml, locale = 'cs' }: BrandedEmailOptions): string {
  const header = isInvoiceLogoUrl(senderLogoUrl)
    ? `<img src="${esc(senderLogoUrl)}" alt="${esc(senderName)}" style="max-height:40px;max-width:220px;display:block" />`
    : `<span style="font-size:16px;font-weight:700;color:#0c0c0e">${esc(senderName)}</span>`

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;background:#ffffff">
      <div style="padding:24px 24px 20px;border-bottom:3px solid #16a34a">
        ${header}
      </div>
      <div style="padding:28px 24px;color:#1e293b">
        ${bodyHtml}
      </div>
      <div style="padding:16px 24px 28px;border-top:1px solid #f1f5f9">
        <a href="https://fakturo.online" style="text-decoration:none">
          <img src="https://fakturo.online/logo.png" alt="Fakturo" style="height:16px;width:auto;display:block;margin-bottom:6px" />
        </a>
        <span style="color:#94a3b8;font-size:11px">${esc(TAGLINE[locale])}</span>
      </div>
    </div>
  `
}
