import Link from 'next/link'
import { TOOL_C } from '@/components/tools/tool-ui'

export type TemplateFormat = 'PDF' | 'Word' | 'Excel'

export type TemplateFile = {
  href: string
  format: TemplateFormat
  label: string
}

export type TemplateSet = {
  id: string
  title: string
  text: string
  preview?: { src: string; alt: string }
  files: TemplateFile[]
  guideHref: string
  guideLabel: string
}

export const INVOICE_TEMPLATES: TemplateSet[] = [
  {
    id: 'neplatce',
    title: 'Faktura neplátce DPH',
    text: 'Běžná tuzemská faktura bez vyčíslené DPH, s poznámkou, že dodavatel není plátcem. PDF je vyplněná ukázka, Word a Excel slouží k úpravě. V Excelu se součty spočítají samy.',
    preview: {
      src: '/blog/vzory/faktura-neplatce-dph.webp',
      alt: 'Ukázka vzoru faktury neplátce DPH se smyšlenými údaji',
    },
    files: [
      { href: '/blog/vzory/vzor-faktura-neplatce-dph.pdf', format: 'PDF', label: 'PDF' },
      { href: '/blog/vzory/vzor-faktury-neplatce-dph.docx', format: 'Word', label: 'Word' },
      { href: '/blog/vzory/vzor-faktury-neplatce-dph.xlsx', format: 'Excel', label: 'Excel' },
    ],
    guideHref: '/blog/faktura-neplatce-dph',
    guideLabel: 'Jak vypadá faktura neplátce DPH',
  },
  {
    id: 'platce',
    title: 'Faktura plátce DPH',
    text: 'Daňový doklad s položkami, sazbou, základem daně a rekapitulací DPH. V Excelu se DPH spočítá ze zadaných částek. Před odesláním zkontroluj DUZP i součet.',
    preview: {
      src: '/blog/vzory/faktura-platce-dph.webp',
      alt: 'Ukázka vzoru daňového dokladu plátce DPH se smyšlenými údaji',
    },
    files: [
      { href: '/blog/vzory/vzor-faktura-platce-dph.pdf', format: 'PDF', label: 'PDF' },
      { href: '/blog/vzory/vzor-faktury-platce-dph.docx', format: 'Word', label: 'Word' },
      { href: '/blog/vzory/vzor-faktury-platce-dph.xlsx', format: 'Excel', label: 'Excel' },
    ],
    guideHref: '/blog/nalezitosti-faktury',
    guideLabel: 'Náležitosti daňového dokladu',
  },
  {
    id: 'zalohova',
    title: 'Zálohová faktura',
    text: 'Žádost o platbu předem. Není to daňový doklad k přijaté platbě; ten se vystavuje až po připsání zálohy. Postup je v článku o zálohové faktuře.',
    preview: {
      src: '/blog/vzory/zalohova-faktura.webp',
      alt: 'Ukázka vzoru zálohové faktury se smyšlenými údaji',
    },
    files: [
      { href: '/blog/vzory/vzor-zalohova-faktura.pdf', format: 'PDF', label: 'PDF' },
      { href: '/blog/vzory/vzor-zalohova-faktura.docx', format: 'Word', label: 'Word' },
      { href: '/blog/vzory/vzor-zalohova-faktura.xlsx', format: 'Excel', label: 'Excel' },
    ],
    guideHref: '/blog/zalohova-faktura-nebo-danovy-doklad',
    guideLabel: 'Zálohová faktura a daňový doklad',
  },
]

export function InvoiceTemplateDownloads() {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {INVOICE_TEMPLATES.map(set => (
        <article
          key={set.id}
          id={set.id}
          style={{ border: `1px solid ${TOOL_C.border}`, borderRadius: 18, overflow: 'hidden', background: '#fff' }}
        >
          <div style={{ display: 'grid', gap: 0 }} className="md:grid-cols-[14rem_1fr]">
            {set.preview && (
              <div style={{ background: TOOL_C.soft, borderBottom: `1px solid ${TOOL_C.border}` }} className="md:border-b-0 md:border-r md:border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={set.preview.src} alt={set.preview.alt} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
              </div>
            )}
            <div style={{ padding: '22px 22px 24px' }}>
              <h2 style={{ fontSize: 22, fontWeight: 600, letterSpacing: -0.5, margin: '0 0 10px', color: TOOL_C.fg }}>{set.title}</h2>
              <p style={{ fontSize: 16, lineHeight: 1.65, color: TOOL_C.fg2, margin: '0 0 18px' }}>{set.text}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                {set.files.map(file => (
                  <a
                    key={file.href}
                    href={file.href}
                    download
                    style={{
                      background: file.format === 'PDF' ? TOOL_C.primary : '#fff',
                      color: file.format === 'PDF' ? '#fff' : TOOL_C.fg2,
                      border: `1px solid ${file.format === 'PDF' ? TOOL_C.primary : TOOL_C.border}`,
                      padding: '10px 16px',
                      borderRadius: 10,
                      fontSize: 14,
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    Stáhnout {file.label}
                  </a>
                ))}
              </div>
              <p style={{ fontSize: 15, margin: 0 }}>
                <Link href={set.guideHref} style={{ color: TOOL_C.primary, textDecoration: 'underline', textUnderlineOffset: 3 }}>{set.guideLabel}</Link>
              </p>
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}
