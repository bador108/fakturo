import { IntlScope } from '@/components/i18n/IntlScope'
import InvoiceGenerator from '@/components/generator/InvoiceGenerator'
import { GeneratorGuideCs } from '@/components/generator/GeneratorGuideCs'
import { GeneratorGuideEn } from '@/components/generator/GeneratorGuideEn'

export function GeneratorOnLanding({ locale }: { locale: string }) {
  return (
    <IntlScope namespaces={['generator', 'invoiceForm']}>
      <div id="generator">
        <InvoiceGenerator />
      </div>
      {locale === 'cs' && <GeneratorGuideCs />}
      {locale === 'en' && <GeneratorGuideEn />}
    </IntlScope>
  )
}
