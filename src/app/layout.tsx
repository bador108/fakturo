// Skutečný kořenový layout (html, body, jazyk) je v [locale]/layout.tsx.
// Tenhle jen propouští obsah — Next.js ho vyžaduje kvůli souborům v kořeni (sitemap, ikony, 404).
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
