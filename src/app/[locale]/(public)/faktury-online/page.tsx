import { ProductLanding, landingMetadata, landingStaticParams } from '@/components/seo/ProductLanding'

type Props = { params: Promise<{ locale: string }> }

export const dynamicParams = false
export const generateStaticParams = landingStaticParams

export async function generateMetadata({ params: paramsPromise }: Props) {
  const params = await paramsPromise
  return landingMetadata('faktury-online', params.locale)
}

export default async function Page({ params: paramsPromise }: Props) {
  const params = await paramsPromise
  return <ProductLanding slug="faktury-online" locale={params.locale} />
}
