import type { Metadata } from 'next'
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Check, Code2, Palette, PenLine, Camera } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { alternates, localeCountry } from '@/i18n/seo'
import type { Locale } from '@/lib/countries'
import { demoAmount, formatMoney } from '@/lib/money'

export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const t = await getTranslations({ locale, namespace: 'recurringPage' })
  return { alternates: alternates(locale, '/pravidelne-fakturace'), title: t('metaTitle'), description: t('metaDescription') }
}

const C = {
  bg: '#ffffff', bgSoft: '#fafafa',
  fg: '#0c0c0e', fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d', primarySoft: '#dcfce7',
  green: '#16a34a', greenSoft: '#dcfce7',
}
const cont = { maxWidth: 1180, margin: '0 auto', padding: '0 32px' }
const disp = { letterSpacing: -2, fontWeight: 600 }

const WHO_ICONS = [Code2, Palette, PenLine, Camera]

export default async function PravidelneFacturacePage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  return <Content />
}

function Content() {
  const t = useTranslations('recurringPage')
  const locale = useLocale() as Locale
  const country = localeCountry(locale)
  const steps = t.raw('steps') as { title: string; text: string }[]
  const capabilities = t.raw('capabilities') as string[]
  const dates = t.raw('exampleDates') as string[]
  const who = t.raw('who') as { label: string; desc: string }[]
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      {/* Hero */}
      <section style={{ ...cont, padding: '96px 32px 80px', textAlign: 'center' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 999, background: C.greenSoft, border: `1px solid ${C.green}33`, fontSize: 12, fontWeight: 600, color: C.green, marginBottom: 24 }}>
          <Check size={14} strokeWidth={2.5} aria-hidden />{t('badge')}
        </div>
        <h1 style={{ ...disp, fontSize: 'clamp(2.4rem, 5vw, 4.5rem)', lineHeight: 1.02, letterSpacing: -3, margin: '0 auto 24px', maxWidth: 860 }}>
          {t('titleA')}<br />{t('titleB')}
        </h1>
        <p style={{ fontSize: 19, lineHeight: 1.55, color: C.muted, margin: '0 auto 40px', maxWidth: 560 }}>
          {t('text')}
        </p>
        <Link href="/sign-up" className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{
          background: C.primary, color: C.bg, padding: '14px 28px', borderRadius: 10,
          fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-block',
          boxShadow: `inset 0 1px 0 rgba(255,255,255,0.15), 0 8px 20px ${C.primary}40`,
        }}>
          {t('cta')}
        </Link>
      </section>

      {/* Pro koho */}
      <section style={{ background: C.bgSoft, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, padding: '80px 0' }}>
        <div style={{ ...cont, textAlign: 'center' }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{t('whoKicker')}</div>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 3rem)', margin: '0 auto 48px', maxWidth: 640, letterSpacing: -1.5 }}>
            {t('whoTitle')}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, maxWidth: 960, margin: '0 auto' }}>
            {who.map((item, i) => {
              const Icon = WHO_ICONS[i % WHO_ICONS.length]
              return (
              <div key={item.label} style={{ padding: 28, borderRadius: 14, background: C.bg, border: `1px solid ${C.border}` }}>
                <div style={{ marginBottom: 14 }}><Icon size={24} color={C.fg} /></div>
                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{item.label}</div>
                <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.5 }}>{item.desc}</div>
              </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ ...cont, padding: '96px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 16 }}>{t('howKicker')}</div>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 3rem)', margin: 0, letterSpacing: -1.5 }}>{t('howTitle')}</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28 }}>
          {steps.map((step, i) => (
            <div key={step.title} style={{ padding: 32, borderRadius: 16, border: `1px solid ${C.border}`, background: C.bg }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.primary, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 16 }}>{t('step', { n: String(i + 1).padStart(2, '0') })}</div>
              <h3 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 12px', letterSpacing: -0.4 }}>{step.title}</h3>
              <p style={{ fontSize: 15, color: C.muted, margin: 0, lineHeight: 1.6 }}>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {locale === 'cs' && (
        <section style={{ ...cont, maxWidth: 824, padding: '0 32px 64px' }}>
          <h2 style={{ fontSize: 26, fontWeight: 600, margin: '0 0 16px' }}>Kde pravidelnou fakturu nastavíš</h2>
          <ol style={{ paddingLeft: 24, margin: 0, color: C.fg2, fontSize: 16, lineHeight: 1.8 }}>
            <li>V účtu s plánem Pro otevři <strong>Opakující se faktury</strong> a klikni na <strong>Nová šablona</strong>.</li>
            <li>Zkontroluj profil dodavatele v Nastavení, vyber klienta a doplň jeho e-mail. Přidej položky, cenu a správné DPH.</li>
            <li>Nastav opakování, datum prvního vystavení a počet dní splatnosti. Před vytvořením šablony ověř všechny údaje.</li>
            <li>Po prvním termínu zkontroluj vystavený doklad a stav odeslání. Šablonu můžeš v přehledu pozastavit.</li>
          </ol>
          <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.7, margin: '16px 0 0' }}>
            Podrobný <Link href="/blog/pravidelna-fakturace" style={{ color: C.primary, textDecoration: 'underline' }}>návod k pravidelné fakturaci</Link> vysvětluje i výběr zakázek a kontrolu plateb.
            {' '}Dostupnost funkce porovnáš v <Link href="/cenik" style={{ color: C.primary, textDecoration: 'underline' }}>ceníku plánů</Link>.
          </p>
        </section>
      )}

      {/* Capabilities */}
      <section style={{ background: C.bgSoft, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, padding: '80px 0' }}>
        <div style={{ ...cont }}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16" style={{ alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>{t('canKicker')}</div>
              <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 32px', letterSpacing: -1.5 }}>{t('canTitle')}</h2>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {capabilities.map(item => (
                  <li key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="8" fill={C.greenSoft} />
                      <path d="M5 8L7 10L11 6" stroke={C.green} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span style={{ fontSize: 15, color: C.fg2, lineHeight: 1.55 }}>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div style={{ padding: 32, borderRadius: 16, background: C.bg, border: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 12, color: C.muted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 16 }}>{t('example')}</div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{t('exampleTitle')}</div>
              <div style={{ fontSize: 14, color: C.muted, marginBottom: 20 }}>{t('exampleTerms', { amount: formatMoney(demoAmount(20000, country.currency), country.currency, country.formatLocale) })}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { date: dates[0], status: t('paid'), paid: true },
                  { date: dates[1], status: t('paid'), paid: true },
                  { date: dates[2], status: t('scheduled'), paid: false },
                ].map((row, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 10, background: C.bgSoft, border: `1px solid ${C.border}` }}>
                    <span style={{ fontSize: 13, color: C.muted }}>{row.date}</span>
                    <span style={{
                      padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                      background: row.paid ? C.greenSoft : C.bgSoft,
                      color: row.paid ? C.green : C.muted,
                      border: row.paid ? 'none' : `1px dashed ${C.border}`,
                    }}>
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '96px 32px' }}>
        <div style={{ ...cont, background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 20, padding: '64px 48px', textAlign: 'center' }}>
          <h2 style={{ ...disp, fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', margin: '0 0 16px' }}>
            {t('ctaTitle')}
          </h2>
          <p style={{ fontSize: 16, color: C.muted, margin: '0 0 32px', lineHeight: 1.6 }}>
            {t('ctaText')}
          </p>
          <Link href="/sign-up" className="transition-transform duration-150 ease-out hover:-translate-y-0.5" style={{
            background: C.primary, color: C.bg, padding: '13px 26px', borderRadius: 10,
            fontSize: 15, fontWeight: 600, textDecoration: 'none', display: 'inline-block',
          }}>
            {t('cta')}
          </Link>
        </div>
      </section>
    </div>
  )
}
