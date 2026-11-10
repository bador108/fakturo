export const FAKTIK_ONBOARDING_EVENT = 'faktik:open-onboarding'
export const ONBOARDING_STEPS = ['supplier', 'client', 'invoice'] as const
export type OnboardingStep = typeof ONBOARDING_STEPS[number]
export interface OnboardingProgress { supplier: boolean; bank: boolean; client: boolean; invoice: boolean }
export interface OnboardingPreference { version: 1; dismissed: boolean; enrolled: boolean; completed: boolean }
interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
const scopeValid = (scope: string) => /^[a-f0-9]{64}$/.test(scope)
const storageKey = (scope: string) => `fakturo:onboarding:v1:${scope}`
const emptyPreference = (): OnboardingPreference => ({ version: 1, dismissed: false, enrolled: false, completed: false })

export function readOnboardingPreference(scope: string, storage: StorageLike | null): OnboardingPreference {
  if (!scopeValid(scope) || !storage) return emptyPreference()
  try {
    const raw = storage.getItem(storageKey(scope))
    if (!raw || raw.length > 300) return emptyPreference()
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1) return emptyPreference()
    const record = value as Record<string, unknown>
    return { version: 1, dismissed: record.dismissed === true, enrolled: record.enrolled === true, completed: record.completed === true }
  } catch { return emptyPreference() }
}

export function writeOnboardingPreference(scope: string, value: OnboardingPreference, storage: StorageLike | null): void {
  if (!scopeValid(scope) || !storage) return
  try { storage.setItem(storageKey(scope), JSON.stringify(value)) } catch { /* A blocked browser storage must not block the guide. */ }
}

export function nextOnboardingStep(progress: OnboardingProgress): OnboardingStep {
  return !progress.supplier || !progress.bank ? 'supplier' : !progress.client ? 'client' : 'invoice'
}

export function onboardingStepFromEvent(value: unknown): OnboardingStep | null {
  if (!value || typeof value !== 'object' || !('step' in value)) return null
  return ONBOARDING_STEPS.includes(value.step as OnboardingStep) ? value.step as OnboardingStep : null
}

export function supplierOnboardingProgress(profile: { name?: string | null; address?: string | null; city?: string | null; zip?: string | null; bank_account?: string | null; iban?: string | null } | null): Pick<OnboardingProgress, 'supplier' | 'bank'> {
  return { supplier: !!profile && [profile.name, profile.address, profile.city, profile.zip].every(value => !!value?.trim()), bank: !!(profile?.bank_account?.trim() || profile?.iban?.trim()) }
}

// Celoobrazovkový průvodce po registraci: pořadí kroků a přeskočení („Doplním později“).
export function nextWizardStep(step: OnboardingStep): OnboardingStep | null {
  const index = ONBOARDING_STEPS.indexOf(step)
  return index >= 0 && index < ONBOARDING_STEPS.length - 1 ? ONBOARDING_STEPS[index + 1] : null
}

export function wizardStepNumber(step: OnboardingStep): 1 | 2 | 3 {
  return (ONBOARDING_STEPS.indexOf(step) + 1) as 1 | 2 | 3
}

// Průvodce vidí jen účet bez první faktury, který ho nezavřel. Stávající účty s fakturou nikdy.
export function shouldShowWizard(progress: Pick<OnboardingProgress, 'invoice'>, preference: OnboardingPreference): boolean {
  return !progress.invoice && !preference.dismissed && !preference.completed
}

// Pochvala po první faktuře: uloží se při prvním uložení a ukáže se právě jednou na detailu té faktury.
interface CelebrationRecord { version: 1; invoiceId: string; shown: boolean }
const celebrationKey = (scope: string) => `fakturo:first-invoice-celebration:v1:${scope}`
const invoiceIdValid = (id: string) => /^[0-9a-f-]{36}$/i.test(id)

function readCelebration(scope: string, storage: StorageLike | null): CelebrationRecord | null {
  if (!scopeValid(scope) || !storage) return null
  try {
    const raw = storage.getItem(celebrationKey(scope))
    if (!raw || raw.length > 200) return null
    const value = JSON.parse(raw) as Partial<CelebrationRecord> | null
    if (!value || value.version !== 1 || typeof value.invoiceId !== 'string' || !invoiceIdValid(value.invoiceId)) return null
    return { version: 1, invoiceId: value.invoiceId, shown: value.shown === true }
  } catch { return null }
}

export function markFirstInvoiceCelebration(scope: string, invoiceId: string, storage: StorageLike | null): void {
  if (!scopeValid(scope) || !storage || !invoiceIdValid(invoiceId)) return
  // Už jednou ukázaná pochvala se nikdy nepřepíše novou fakturou.
  if (readCelebration(scope, storage)?.shown) return
  try { storage.setItem(celebrationKey(scope), JSON.stringify({ version: 1, invoiceId, shown: false })) } catch { /* best effort */ }
}

/** Vrátí true jen jednou: na detailu právě té první faktury, která se ještě neukázala. */
export function takeFirstInvoiceCelebration(scope: string, invoiceId: string, storage: StorageLike | null): boolean {
  const record = readCelebration(scope, storage)
  if (!storage || !record || record.shown || record.invoiceId !== invoiceId) return false
  try { storage.setItem(celebrationKey(scope), JSON.stringify({ ...record, shown: true })) } catch { return false }
  return true
}
