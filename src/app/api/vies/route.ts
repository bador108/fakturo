import { NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '@/lib/rateLimit'
import { apiT } from '@/lib/apiLocale'
import { checkVat, parseVatId } from '@/lib/vies'

const RATE_LIMIT_MAX = 30
const RATE_LIMIT_WINDOW_MIN = 60

export async function GET(req: Request) {
  const t = await apiT(req)
  const ip = getClientIp(req)
  const allowed = await checkRateLimit('vies_lookup_requests', ip, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MIN)
  if (!allowed) {
    return NextResponse.json({ error: t('tooManyRequests'), status: 'unavailable', code: 'RATE_LIMIT' }, { status: 429 })
  }

  const { searchParams } = new URL(req.url)
  const vat = searchParams.get('vat') ?? ''
  const country = searchParams.get('country') ?? undefined
  const parsed = parseVatId(vat, country)

  if (!parsed) {
    return NextResponse.json(
      { status: 'invalid_input', error: t('viesInvalidInput'), code: 'INVALID_INPUT' },
      { status: 400 },
    )
  }

  const result = await checkVat(parsed.countryCode, parsed.vatNumber)

  if (result.status === 'invalid_input') {
    return NextResponse.json(
      { status: 'invalid_input', error: t('viesInvalidInput'), code: 'INVALID_INPUT', fault: result.fault },
      { status: 400 },
    )
  }

  // valid / invalid / unavailable — never block issuing an invoice; client shows a hint only
  return NextResponse.json({
    status: result.status,
    countryCode: result.countryCode ?? parsed.countryCode,
    vatNumber: result.vatNumber ?? parsed.vatNumber,
    name: result.name,
    address: result.address,
    fault: result.fault,
  })
}
