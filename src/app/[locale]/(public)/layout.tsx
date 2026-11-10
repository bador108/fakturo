import { SiteNav } from '@/components/layout/SiteNav'
import { PublicFooter } from '@/components/layout/PublicFooter'
import { IntlScope } from '@/components/i18n/IntlScope'
import { PUBLIC_NAMESPACES } from '@/i18n/scopes'
import { FK, FK_TYPE } from '@/lib/design/tokens'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <IntlScope namespaces={PUBLIC_NAMESPACES}>
    <div style={{ background: FK.canvas, minHeight: '100vh', fontFamily: FK_TYPE.font, WebkitFontSmoothing: 'antialiased' as const, color: FK.ink }}>
      <SiteNav />
      <main>{children}</main>
      <PublicFooter />
    </div>
    </IntlScope>
  )
}
