import type { Metadata } from 'next'
import Link from 'next/link'
import { setRequestLocale } from 'next-intl/server'
import { GdprEn } from '@/components/legal/GdprEn'
import type { Locale } from '@/lib/countries'

// Česky závazné znění, ostatní jazyky dostanou anglický překlad (canonical na /en/gdpr).
export async function generateMetadata({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await paramsPromise
  const languages = { cs: '/gdpr', en: '/en/gdpr', 'x-default': '/en/gdpr' }
  if (locale === 'cs') {
    return {
      alternates: { canonical: '/gdpr', languages },
      title: 'Ochrana osobních údajů (GDPR) – Fakturo',
      description: 'Zásady ochrany osobních údajů Fakturo. Jak zpracováváme a chráníme vaše data v souladu s GDPR.',
    }
  }
  return {
    alternates: { canonical: '/en/gdpr', languages },
    title: 'Privacy policy (GDPR) – Fakturo',
    description: 'Fakturo privacy policy. How we process and protect your data in line with the GDPR.',
  }
}

const C = {
  bg: '#ffffff', bgSoft: '#fafafa',
  fg: '#0c0c0e', fg2: '#1f1f23',
  muted: '#6b7280',
  border: '#ececef',
  primary: '#15803d',
}
const cont = { maxWidth: 800, margin: '0 auto', padding: '0 32px' }
const disp = { letterSpacing: -2, fontWeight: 600 }

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} style={{ marginBottom: 48, scrollMarginTop: 96 }}>
      <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 16px', letterSpacing: -0.5 }}>{title}</h2>
      <div style={{ fontSize: 15, color: C.fg2, lineHeight: 1.75 }}>{children}</div>
    </section>
  )
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul style={{ margin: '12px 0', padding: 0, listStyle: 'none' }}>
      {items.map(item => (
        <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
          <span style={{ color: C.primary, fontWeight: 600, flexShrink: 0, marginTop: 1 }}>–</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function GdprPage({ params: paramsPromise }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await paramsPromise
  setRequestLocale(locale)
  // Mimo češtinu se ukazuje anglický text — čtečky a vyhledávače musí vědět, že je anglicky
  return locale === 'cs' ? <GdprCs /> : <div lang="en"><GdprEn /></div>
}

function GdprCs() {
  return (
    <div style={{ background: C.bg, color: C.fg }}>
      {/* Header */}
      <section style={{ ...cont, padding: '80px 32px 56px' }}>
        <div style={{ fontSize: 12, color: C.primary, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 20 }}>Právní dokument</div>
        <h1 style={{ ...disp, fontSize: 'clamp(2rem, 4vw, 3.5rem)', lineHeight: 1.05, letterSpacing: -2.5, margin: '0 0 20px' }}>
          Ochrana osobních údajů
        </h1>
        <div style={{ fontSize: 14, color: C.muted, padding: '12px 16px', background: C.bgSoft, border: `1px solid ${C.border}`, borderRadius: 8, display: 'inline-block' }}>
          Platné od 1. 1. 2026 · Naposledy aktualizováno: 28. 9. 2026
        </div>
      </section>

      {/* Document content */}
      <div style={{ ...cont, padding: '0 32px 96px' }}>

        <Section title="1. Správce osobních údajů">
          <p>Správcem osobních údajů je Jiří Zahrádka, IČO 29695759, fyzická osoba podnikající dle živnostenského zákona, provozovatel služby Fakturo (<strong>fakturo.online</strong>), Česká republika.</p>
          <p style={{ marginTop: 12 }}>Kontaktní e-mail: <strong>support@fakturo.online</strong></p>
        </Section>

        <Section title="2. Jaké osobní údaje zpracováváme">
          <p>Při užívání služby Fakturo zpracováváme tyto kategorie osobních údajů:</p>
          <BulletList items={[
            'Registrační údaje: jméno, e-mailová adresa, heslo (uloženo jako hash)',
            'Fakturační údaje: IČO, DIČ, adresa, bankovní spojení',
            'Údaje klientů: jméno/název, adresa, IČO, e-mail (zadávané uživatelem)',
            'Transakční data: faktury, platby, historické záznamy',
            'Technické údaje: IP adresa, typ prohlížeče, cookies, logy',
          ]} />
          <p style={{ marginTop: 12 }}>Údaje o vašich klientech a dodavatelích, které do aplikace zadáte, zpracováváme jen pro vás. Jejich správcem jste vy, my jsme zpracovatel. Podmínky tohoto zpracování upravuje článek 9 <Link href="/obchodni-podminky" style={{ color: C.primary, textDecoration: 'none' }}>obchodních podmínek</Link>.</p>
        </Section>

        <Section title="3. Účel a právní základ zpracování">
          <p>Osobní údaje zpracováváme na základě těchto právních titulů:</p>
          <BulletList items={[
            'Plnění smlouvy (čl. 6 odst. 1 písm. b) GDPR) — provoz uživatelského účtu a poskytování služby',
            'Oprávněný zájem (čl. 6 odst. 1 písm. f) GDPR) — bezpečnost, prevence podvodů, technický provoz',
            'Plnění právní povinnosti (čl. 6 odst. 1 písm. c) GDPR) — daňové a účetní předpisy',
            'Souhlas (čl. 6 odst. 1 písm. a) GDPR) — analytické cookies Google Analytics, marketingová komunikace',
          ]} />
        </Section>

        <Section title="4. Doba uchovávání dat">
          <BulletList items={[
            'Uživatelský účet (e-mail, jméno, fakturační údaje): po dobu trvání účtu a 1 rok po jeho zrušení kvůli případným nárokům',
            'Data, která v aplikaci vytváříte (faktury, klienti, výdaje, účtenky): po dobu trvání účtu. Po zrušení účtu je do 30 dnů smažeme. Vystavené faktury musíte jako jejich vystavitel uchovávat po dobu stanovenou zákonem, před zrušením účtu si je proto vyexportujte.',
            'Doklady o platbách za předplatné: po dobu stanovenou daňovými a účetními předpisy',
            'Technické logy: 90 dní',
            'Souhlas s analytickými cookies: 6 měsíců, pak se zeptáme znovu',
            'Marketingové souhlasy: do odvolání souhlasu',
          ]} />
        </Section>

        <Section title="5. Příjemci osobních údajů">
          <p>Vaše data sdílíme pouze s důvěryhodnými zpracovateli v nezbytném rozsahu:</p>
          <BulletList items={[
            'Clerk Inc. — autentizace uživatelů (USA, standardní smluvní doložky EU)',
            'Supabase Inc. — databáze a úložiště (Londýn, Velká Británie — země s rozhodnutím EU o odpovídající ochraně osobních údajů)',
            'Stripe Inc. — zpracování plateb (USA, standardní smluvní doložky EU)',
            'Vercel Inc. — hosting webové aplikace (USA, standardní smluvní doložky EU)',
            'Resend Inc. — odesílání e-mailů a příjem účtenek zaslaných e-mailem (USA, standardní smluvní doložky EU)',
            'Google Ireland Ltd. (Google Analytics) — měření návštěvnosti webu, pouze s vaším souhlasem (EU, předávání do USA na základě standardních smluvních doložek EU)',
          ]} />
          <p style={{ marginTop: 12 }}>S údaji vašich klientů pracují jen Supabase, Vercel a Resend (odesílání faktur a upomínek). O plánované změně zpracovatelů vás informujeme nejméně 14 dní předem.</p>
          <p style={{ marginTop: 12 }}>Data neprodáváme třetím stranám ani je nepoužíváme k reklamním účelům.</p>
        </Section>

        <Section title="6. Vaše práva">
          <p>Jako subjekt údajů máte tato práva:</p>
          <BulletList items={[
            'Právo na přístup k osobním údajům (čl. 15 GDPR)',
            'Právo na opravu nepřesných údajů (čl. 16 GDPR)',
            'Právo na výmaz, tzv. právo být zapomenut (čl. 17 GDPR)',
            'Právo na omezení zpracování (čl. 18 GDPR)',
            'Právo na přenositelnost dat (čl. 20 GDPR) — export v PDF nebo CSV',
            'Právo vznést námitku (čl. 21 GDPR)',
            'Právo podat stížnost u Úřadu pro ochranu osobních údajů (uoou.cz)',
          ]} />
          <p style={{ marginTop: 12 }}>Žádost o uplatnění práv zasílejte na: <strong>support@fakturo.online</strong>. Odpovídáme do 30 dnů.</p>
        </Section>

        <Section title="7. Soubory cookies" id="cookies">
          <BulletList items={[
            'Nezbytné cookies — přihlášení (Clerk) a uložení vaší volby ohledně cookies a výběru země. Bez nich aplikace nefunguje, souhlas nevyžadují.',
            'Měření návštěvnosti Vercel Web Analytics — nepoužívá cookies ani neukládá nic do vašeho zařízení, pracuje jen s anonymními souhrnnými údaji.',
            'Analytické cookies Google Analytics (Google Ireland Ltd.) — spustí se pouze s vaším souhlasem. Pomáhají nám zjistit, kolik lidí web navštěvuje a odkud přicházejí. Souhlas platí 6 měsíců.',
          ]} />
          <p style={{ marginTop: 12 }}>Souhlas můžete kdykoli změnit nebo odvolat přes odkaz „Nastavení cookies“ v patičce webu. Cookies lze také spravovat v nastavení vašeho prohlížeče.</p>
        </Section>

        <Section title="8. Zabezpečení dat">
          <p>K ochraně vašich dat jsme přijali tato technická a organizační opatření:</p>
          <BulletList items={[
            'Šifrování přenosu dat (HTTPS/TLS)',
            'Šifrování dat v databázi (AES-256)',
            'Oddělení dat jednotlivých uživatelů přímo v databázi',
            'Ověření přihlášení kódem z e-mailu',
            'Pravidelné šifrované zálohy databáze',
            'Přístup na principu nejnižších oprávnění',
          ]} />
        </Section>

        <Section title="9. Změny těchto zásad">
          <p>O podstatných změnách vás budeme informovat e-mailem a upozorněním v aplikaci, a to nejméně 14 dní předem. Aktuální verze je vždy dostupná na této stránce.</p>
        </Section>

        <Section title="10. Kontakt">
          <p>Pro jakékoli dotazy ke zpracování osobních údajů nás kontaktujte:</p>
          <BulletList items={[
            'E-mail: support@fakturo.online',
            'Formulář: fakturo.online/kontakt',
          ]} />
        </Section>
      </div>
    </div>
  )
}
