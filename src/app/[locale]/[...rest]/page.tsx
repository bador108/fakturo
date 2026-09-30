import { notFound } from 'next/navigation'

// Neznámá adresa pod jazykem → lokalizovaná 404 ([locale]/not-found.tsx).
export default function CatchAll() {
  notFound()
}
