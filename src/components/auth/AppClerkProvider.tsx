import { ClerkProvider } from '@clerk/nextjs'
import type { ReactNode } from 'react'

// Clerk (přihlášení) jen tam, kde je potřeba: appka a přihlašovací stránky. Veřejný web ho nenačítá,
// ušetří tím ~300 KB JavaScriptu a na mobilu se vykreslí rychleji (důležité pro Google).
export function AppClerkProvider({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: '#16a34a',
          colorForeground: '#0f172a',
          colorMutedForeground: '#64748b',
          colorBackground: '#ffffff',
          colorInput: '#ffffff',
          colorInputForeground: '#0f172a',
          fontFamily: 'var(--font-dm-sans), sans-serif',
          borderRadius: '0.75rem',
        },
      }}
    >
      {children}
    </ClerkProvider>
  )
}
