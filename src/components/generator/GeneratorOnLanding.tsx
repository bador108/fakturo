import { IntlScope } from '@/components/i18n/IntlScope'
import InvoiceGenerator from '@/components/generator/InvoiceGenerator'
import { GeneratorGuideCs } from '@/components/generator/GeneratorGuideCs'
import { GeneratorGuideEn } from '@/components/generator/GeneratorGuideEn'

export function GeneratorOnLanding({ locale, faq, children }: { locale: string; faq: [string, string][]; children?: React.ReactNode }) {
  return (
    <IntlScope namespaces={['generator', 'invoiceForm']}>
      <div id="generator">
        <InvoiceGenerator />
      </div>
      {children}
      {locale === 'cs' && <GeneratorGuideCs faq={faq} />}
      {locale === 'en' && <GeneratorGuideEn faq={faq} />}
    </IntlScope>
  )
}
