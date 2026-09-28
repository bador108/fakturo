import { AppClerkProvider } from '@/components/auth/AppClerkProvider'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AppClerkProvider>{children}</AppClerkProvider>
}
