import Link from 'next/link'

// Návod a časté otázky pod generátorem (jen česky) — stránka se samotným formulářem je pro vyhledávače „prázdná“
// a lidé hledají „faktura online“, „pro neplátce DPH“ nebo „zálohová faktura online“.
export const GENERATOR_GUIDE_FAQ: [string, string][] = [
  ['Je generátor faktur opravdu zdarma?', 'Ano. Fakturu vyplníš a stáhneš v PDF bez registrace, bez poplatku a bez karty. Když budeš chtít faktury ukládat, posílat e-mailem a hlídat platby, založ si účet — v tarifu Zdarma vystavíš neomezeně faktur až pro 5 klientů.'],
  ['Ukládáte údaje, které do generátoru vyplním?', 'Rozepsané údaje zůstávají dočasně v tomto prohlížeči na 24 hodin, abys je neztratil při obnovení stránky. Můžeš je kdykoliv vymazat tlačítkem ve formuláři. Pro vytvoření PDF se odešlou ke zpracování; do účtu se faktura uloží až po přihlášení, kontrole a potvrzení uložení.'],
  ['Můžu vystavit fakturu jako neplátce DPH?', 'Ano. V generátoru odškrtni políčko Plátce DPH. Faktura pak nebude mít vyčíslenou daň a doplní se poznámka, že dodavatel není plátcem DPH. Zákon tu větu nevyžaduje, ale odběrateli vysvětlí, proč DPH chybí. Neplátce daň uvádět nesmí: kdo ji na dokladu vyčíslí, může ji muset odvést. Vzor a rozpis údajů je v článku o faktuře pro neplátce DPH.'],
  ['Jaké údaje můžu na faktuře vyplnit?', 'Formulář má pole pro dodavatele, odběratele, číslo dokladu, data, položky a platební údaje. V režimu plátce DPH vyplníš také DIČ a datum uskutečnění zdanitelného plnění. Generátor spočítá rozpis DPH podle zadaných sazeb.'],
  ['Můžu fakturu vyplnit ve Wordu nebo Excelu?', 'Můžeš. Šablony faktury ve Wordu a v Excelu pro plátce i neplátce DPH jsou ke stažení zdarma u článku Vzor faktury. V generátoru je to ale rychlejší: součty a DPH se spočítají samy a faktura dostane QR kód pro platbu.'],
  ['Jak funguje QR platba na faktuře?', 'Když vyplníš platný IBAN, PDF dostane QR kód ve formátu QR Platba s účtem, částkou a variabilním symbolem. Klient ho naskenuje v aplikaci české banky a údaje se předvyplní, nic nepřepisuje. Bez vyplněného IBAN kód na faktuře nevznikne. Samostatný kód mimo fakturu sestavíš v generátoru QR platby.'],
]

const h2 = 'text-xl font-semibold text-slate-900 tracking-tight'
const p = 'text-[15px] leading-7 text-slate-600'
const a = 'text-brand underline underline-offset-2'

// FAQ se vykresluje jednou, sloučené s FAQ stránky; strukturovaná data FAQ vydává jen ProductLanding.
export function GeneratorGuideCs({ faq }: { faq: [string, string][] }) {
  return (
    <section className="max-w-5xl mx-auto px-4 pb-20 pt-4">
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 md:p-10 grid gap-10 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className={h2}>Generátor faktur bez registrace</h2>
          <p className={p}>
            V generátoru Fakturo vystavíš běžnou nebo zálohovou fakturu a stáhneš ji v PDF zdarma bez registrace. Kdy stačí jednorázové PDF a kdy se hodí účet, popisuje stránka <Link className={a} href="/faktura-online-zdarma">faktura online zdarma</Link>. Pokud chceš ukládat doklady a používat stejné klienty opakovaně, účet zdarma umožňuje vystavovat neomezeně faktur až pro 5 klientů. Rozdíly mezi tarify najdeš v <Link className={a} href="/cenik">ceníku Fakturo</Link>.
          </p>
          <h2 className={`${h2} pt-4`}>Jak vystavit fakturu online</h2>
          <ol className={`${p} list-decimal pl-5 space-y-2`}>
            <li>Vyplň údaje dodavatele a odběratele. U české firmy můžeš zadat IČO a načíst název a adresu z ARESu. Načtené údaje zkontroluj.</li>
            <li>Nech zaškrtnuté Plátce DPH, nebo ho odškrtni, pokud plátcem nejsi.</li>
            <li>Přidej položky s množstvím a cenou, součty se spočítají samy.</li>
            <li>Zkontroluj číslo dokladu, splatnost, částku a platební údaje. Pak stáhni PDF a pošli ho klientovi.</li>
          </ol>
          <h3 className="text-[15px] font-semibold text-slate-900">Příklad položky na faktuře</h3>
          <p className={p}>
            Za tři hodiny úprav webu po 800 Kč zadej popis „Úpravy webu“, množství 3, jednotku hodina a cenu 800 Kč. U neplátce DPH je částka za tuto položku 2 400 Kč. Vyplněný doklad si můžeš prohlédnout ve <Link className={a} href="/blog/vzor-faktury">vzorech faktur</Link>.
          </p>
          <h2 className={`${h2} pt-4`}>Faktura pro neplátce DPH</h2>
          <p className={p}>
            Neplátce na faktuře DPH nevyčísluje. <Link className={a} href="/faktura-online-zdarma?neplatce=1">Otevři generátor rovnou pro neplátce</Link> nebo
            se podívej na <Link className={a} href="/blog/faktura-neplatce-dph">vzor faktury neplátce DPH</Link> s vysvětlením.
          </p>
          <h2 className={`${h2} pt-4`}>Zálohová faktura online</h2>
          <p className={p}>
            Zálohovou fakturu vystavíš stejně, jen v poli Typ dokladu zvolíš Zálohová faktura — <Link className={a} href="/faktura-online-zdarma?typ=zalohova">otevřít generátor se zálohovou fakturou</Link>.
            Rozdíl oproti daňovému dokladu vysvětluje článek <Link className={a} href="/blog/zalohova-faktura-nebo-danovy-doklad">zálohová faktura nebo daňový doklad</Link>.
          </p>
          <h2 className={`${h2} pt-4`}>Vzor faktury ve Wordu a Excelu</h2>
          <p className={p}>
            Radši vyplňuješ šablonu? <Link className={a} href="/blog/vzor-faktury">Vzory faktur</Link> si stáhneš v PDF, Wordu i Excelu, jak je vyplnit,
            popisuje článek <Link className={a} href="/blog/vzor-faktury">faktura v Excelu a Wordu</Link>. Co je faktura a jaké jsou její druhy,
            najdeš v článku <Link className={a} href="/blog/nalezitosti-faktury">co je faktura</Link>.
          </p>
          <h2 className={`${h2} pt-4`}>Faktura do zahraničí a v eurech</h2>
          <p className={p}>
            Měnu faktury přepneš nahoře ve formuláři. Co napsat na fakturu pro firmu z EU a kdy se použije reverse charge, popisuje
            článek <Link className={a} href="/blog/faktura-do-zahranici">faktura do zahraničí</Link>, přepočet DPH kurzem ČNB
            článek <Link className={a} href="/blog/faktura-v-eurech">faktura v eurech</Link>. Cenu s DPH a bez DPH rychle spočítáš
            v <Link className={a} href="/kalkulacka-dph">kalkulačce DPH</Link>.
          </p>
        </div>
        <div>
          <h2 className={h2}>Časté otázky</h2>
          <div className="mt-2 divide-y divide-slate-100">
            {faq.map(([q, ans]) => (
              <div key={q} className="py-4">
                <h3 className="text-[15px] font-semibold text-slate-900">{q}</h3>
                <p className={`${p} mt-1`}>{ans}</p>
              </div>
            ))}
          </div>
          <p className={`${p} pt-2`}>
            Chceš mít klienty a doklady uložené? <Link className={a} href="/sign-up">Založ si účet zdarma</Link> a po kontrole přenes rozpracovanou fakturu z generátoru.
          </p>
          <p className={`${p} pt-2`}>
            Co všechno musí faktura obsahovat, popisuje článek <Link className={a} href="/blog/nalezitosti-faktury">náležitosti faktury</Link>.
            Jak faktury číslovat a jakou dát splatnost, najdeš v článcích <Link className={a} href="/blog/cislovani-faktur">číslování faktur</Link> a <Link className={a} href="/blog/splatnost-faktury">splatnost faktury</Link>.
          </p>
        </div>
      </div>
    </section>
  )
}
