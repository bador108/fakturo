import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'
import { apiT } from '@/lib/apiLocale'
import { lookupAres } from '@/lib/ares'

const RATE_LIMIT_MAX = 30
const RATE_LIMIT_WINDOW_MIN = 60

const ERROR_STATUS = { invalid: 400, not_found: 404, unavailable: 503 } as const

export async function GET(req: Request) {
  const t = await apiT(req)
  const ip = getClientIp(req)
  const allowed = await checkRateLimit('ares_lookup_requests', ip, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MIN)
  if (!allowed) {
    return NextResponse.json({ error: t('tooManyRequests') }, { status: 429 })
  }

  const { searchParams } = new URL(req.url)
  const ico = searchParams.get('ico') ?? ''
  const result = await lookupAres(ico)

  if (!result.ok) {
    if (result.error === 'invalid') {
      return NextResponse.json({ error: t('invalidCompanyId') }, { status: ERROR_STATUS.invalid })
    }
    if (result.error === 'not_found') {
      return NextResponse.json({ error: 'Firma nenalezena v ARESu' }, { status: ERROR_STATUS.not_found })
    }
    return NextResponse.json({ error: 'Registr ARES je teď nedostupný' }, { status: ERROR_STATUS.unavailable })
  }

  const { company } = result
  return NextResponse.json({
    name: company.name,
    address: company.address,
    city: company.city,
    zip: company.zip,
    dic: company.dic,
    legalForm: company.legalForm,
    ico: company.ico,
  })
}
