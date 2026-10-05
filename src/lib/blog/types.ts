export type Block =
  | { t: 'h2'; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }
  | { t: 'quote'; text: string }
  | { t: 'tip'; title: string; text: string }
  // Ukázka dokladu: obrázek z public/, volitelně odkaz na PDF ke stažení
  | { t: 'figure'; src: string; width: number; height: number; alt: string; caption?: string; pdf?: string }
  // Vzor textu ke zkopírování (upomínka apod.)
  | { t: 'template'; title: string; text: string }
  // Časté otázky — vykreslí se jako sekce a zároveň jako FAQPage pro vyhledávače
  | { t: 'faq'; items: { q: string; a: string }[] }

export interface Post {
  slug: string
  title: string
  // Titulek do <title> a výsledků vyhledávání, když má být jiný než nadpis článku
  seoTitle?: string
  description: string
  category: string
  published: string
  updated?: string
  blocks: Block[]
  related: string[]
}
