import { ProductLanding, landingMetadata, landingStaticParams } from '@/components/seo/ProductLanding'

type Props = { params: { locale: string } }

export const dynamicParams = false
export const generateStaticParams = landingStaticParams

export function generateMetadata({ params }: Props) {
  return landingMetadata('generator-faktur', params.locale)
}

export default function Page({ params }: Props) {
  return <ProductLanding slug="generator-faktur" locale={params.locale} />
}
