export const TOOL_C = {
  fg: '#0c0c0e',
  fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
  soft: '#fafafa',
} as const

export const TOOL_LINKS = [
  { href: '/kalkulacka-dph', title: 'Kalkulačka DPH', text: 'Přepočet ceny bez DPH a s DPH pro sazby 21 % a 12 %.' },
  { href: '/generator-qr-platby', title: 'Generátor QR platby', text: 'QR kód ve formátu QR Platba ke stažení jako PNG nebo SVG.' },
  { href: '/vyhledavani-ico', title: 'Vyhledávání firmy podle IČO', text: 'Název, adresa, DIČ a právní forma z veřejného registru ARES.' },
  { href: '/sablony-faktur', title: 'Šablony faktur', text: 'Vzory pro plátce i neplátce DPH ve Wordu, Excelu a PDF.' },
  { href: '/faktura-online-zdarma', title: 'Faktura online zdarma', text: 'Vyplň doklad a stáhni PDF s QR platbou, bez registrace.' },
] as const

export const h2 = {
  fontSize: 28,
  fontWeight: 600,
  letterSpacing: -1,
  lineHeight: 1.2,
  color: TOOL_C.fg,
  margin: '56px 0 16px',
} as const

export const body = {
  fontSize: 17,
  lineHeight: 1.75,
  color: TOOL_C.fg2,
  margin: '0 0 16px',
} as const

export const link = {
  color: TOOL_C.primary,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
} as const
