export type BlogToolId = 'invoice-checker' | 'late-payment' | 'vat-threshold'

export type Block =
  | { t: 'h2'; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }
  | { t: 'table'; caption: string; headers: string[]; rows: string[][] }
  | { t: 'quote'; text: string }
  | { t: 'tip'; title: string; text: string }
  // Ukázka dokladu nebo snímek z appky: obrázek z public/, volitelně odkaz na PDF ke stažení.
  // step = pořadí kroku v HowTo (JSON-LD), ke kterému obrázek patří; v textu se nezobrazuje.
  | { t: 'figure'; src: string; width: number; height: number; alt: string; caption?: string; pdf?: string; step?: number }
  // Vzor textu ke zkopírování (upomínka apod.)
  | { t: 'template'; title: string; text: string }
  // Soubory ke stažení (šablony ve Wordu, Excelu, PDF) z public/
  | { t: 'downloads'; title: string; items: { href: string; label: string; format: 'PDF' | 'Word' | 'Excel' }[] }
  // Časté otázky — vykreslí se jako sekce a zároveň jako FAQPage pro vyhledávače
  | { t: 'faq'; items: { q: string; a: string }[] }
  // Interaktivní nástroj v článku (kontrola údajů, úrok z prodlení, limit DPH)
  | { t: 'tool'; id: BlogToolId }

export interface ArticleSource {
  title: string
  url: string
  detail: string
  // Datum porovnání konkrétních tvrzení se zdrojem, nikoli odborný posudek.
  checked?: string
}

export interface PostReviewer {
  name: string
  role: string
  url?: string
}

export interface Post {
  slug: string
  title: string
  // Titulek do <title> a výsledků vyhledávání, když má být jiný než nadpis článku
  seoTitle?: string
  description: string
  // Krátká citovatelná odpověď na otázku z H1, zobrazí se nad první H2. Jen fakta z článku.
  answer?: string
  category: string
  published: string
  updated?: string
  blocks: Block[]
  related: string[]
  // Citace předpisu není potvrzením odborné kontroly článku.
  sources?: ArticleSource[]
  howTo?: boolean
  // Vyplnit jen tehdy, když článek skutečně zkontroloval jmenovaný účetní nebo daňový poradce.
  reviewedBy?: PostReviewer
  // Changelog a podobné texty, které nepatří mezi návody.
  noindex?: boolean
}
