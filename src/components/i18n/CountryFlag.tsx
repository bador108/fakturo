import { AT, CZ, DE, ES, FR, GB, IE, IT, NL, PL, PT, SK, US } from 'country-flag-icons/react/3x2'
import type { CountryCode } from '@/lib/countries'
import { cn } from '@/lib/utils'

const FLAGS: Record<CountryCode, typeof CZ> = { AT, CZ, DE, ES, FR, GB, IE, IT, NL, PL, PT, SK, US }

// SVG vlajky — emoji vlajky Windows nevykreslí (ukáže jen písmena „CZ“).
export function CountryFlag({ code, className }: { code: CountryCode; className?: string }) {
  const Flag = FLAGS[code]
  return <Flag aria-hidden className={cn('inline-block h-3.5 w-[21px] shrink-0 rounded-[3px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]', className)} />
}
