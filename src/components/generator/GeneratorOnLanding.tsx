import { IntlScope } from '@/components/i18n/IntlScope'
import InvoiceGenerator from '@/components/generator/InvoiceGenerator'
import { GeneratorGuideCs } from '@/components/generator/GeneratorGuideCs'
import { GeneratorGuideEn } from '@/components/generator/GeneratorGuideEn'

export function GeneratorOnLanding({ locale, faq }: { locale: string; faq: [string, string][] }) {
  return (
    <IntlScope namespaces={['generator', 'invoiceForm']}>
      <div id="generator">
        <InvoiceGenerator />
      </div>
      {locale === 'cs' && <GeneratorGuideCs faq={faq} />}
      {locale === 'en' && <GeneratorGuideEn faq={faq} />}
    </IntlScope>
  )
}
