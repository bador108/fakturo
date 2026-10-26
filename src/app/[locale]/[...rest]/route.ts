import { notFoundResponse } from '@/lib/seo/not-found-response'

type Context = { params: Promise<{ locale: string; rest: string[] }> }

// A page-level notFound() can run after the locale layout has streamed HTTP 200.
// Unknown routes need a complete response with status 404 before any UI streams.
export async function GET(_request: Request, { params }: Context) {
  const { locale } = await params
  return notFoundResponse(locale)
}

export async function HEAD(_request: Request, { params }: Context) {
  const { locale } = await params
  return notFoundResponse(locale, true)
}
