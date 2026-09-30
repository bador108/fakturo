import { AppClerkProvider } from '@/components/auth/AppClerkProvider'
import { IntlScope } from '@/components/i18n/IntlScope'
import { AUTH_NAMESPACES } from '@/i18n/scopes'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <IntlScope namespaces={AUTH_NAMESPACES}>
      <AppClerkProvider>{children}</AppClerkProvider>
    </IntlScope>
  )
}
