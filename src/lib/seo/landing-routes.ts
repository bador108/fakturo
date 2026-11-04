export const LANDING_LOCALES = ['cs', 'en'] as const
export type LandingLocale = typeof LANDING_LOCALES[number]
export const LANDING_SLUGS = [
  'faktura-online-zdarma', 'faktury-online', 'vystavit-fakturu-online',
] as const
export type LandingSlug = typeof LANDING_SLUGS[number]
