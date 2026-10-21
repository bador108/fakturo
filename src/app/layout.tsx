// Skutečný kořenový layout (html, body, jazyk) je v [locale]/layout.tsx.
// Tenhle jen propouští obsah — Next.js ho vyžaduje kvůli souborům v kořeni (sitemap, ikony, 404).
export const metadata = { metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://fakturo.online') }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
