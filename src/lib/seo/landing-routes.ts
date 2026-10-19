export const LANDING_LOCALES = ['cs', 'en'] as const
export type LandingLocale = typeof LANDING_LOCALES[number]
export const LANDING_SLUGS = [
  'faktura-online', 'faktury-online', 'online-fakturace',
  'faktura-online-zdarma', 'vystavit-fakturu-online', 'generator-faktur',
] as const
export type LandingSlug = typeof LANDING_SLUGS[number]
