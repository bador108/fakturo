import type { Block } from '@/lib/blog/types'

import type { LandingLocale, LandingSlug } from './landing-routes'
export { LANDING_LOCALES, LANDING_SLUGS } from './landing-routes'
export type { LandingLocale, LandingSlug } from './landing-routes'

type Content = {
  title: string
  description: string
  heading: string
  intro: string
  blocks: Block[]
  faq: [string, string][]
}

export const LANDINGS: Record<LandingSlug, Record<LandingLocale, Content>> = {
  'faktury-online': {
    cs: {
      title: 'Faktury online: klienti, doklady a úhrady | Fakturo',
      description: 'Vystavuj faktury online a měj přehled o úhradách. Ulož si klienty, stáhni PDF a spáruj platby z výpisu. Free plán pro až 5 klientů zdarma.',
      heading: 'Faktury online: přehled faktur a plateb',
      intro: 'Faktury v e-mailu. Platby v bance. Splatnosti v hlavě. Dej si je na jedno místo a hned uvidíš, co už je zaplacené.',
      blocks: [
        { t: 'h2', text: 'Míň přepisování u každé další faktury' },
        { t: 'ul', items: ['Ulož si klienta a příště ho jen vyber.', 'Čísla faktur na sebe navazují. Nemusíš kontrolovat poslední soubor.', 'PDF pošli e-mailem nebo klientovi nasdílej odkaz na fakturu.'] },
        { t: 'h2', text: 'Historie faktur na jednom místě' },
        { t: 'p', text: 'Vystavené faktury zůstávají v účtu. Dohledáš, co jsi komu fakturoval, a uvidíš, které faktury jsou zaplacené a které čekají na úhradu.' },
        { t: 'h2', text: 'Platby z výpisu místo ručního hledání' },
        { t: 'p', text: 'Bankovní výpis nahraješ ručně a zkontroluješ navržené shody. Fakturo se k bance přímo nepřipojuje. Až je potvrdíš, faktury se označí jako zaplacené. Jak na to, ukazuje [párování plateb z bankovního výpisu](/blog/parovani-plateb-z-bankovniho-vypisu).' },
        { t: 'h2', text: 'V plánu Pro: pravidelné faktury a upomínky' },
        { t: 'p', text: 'Tyto funkce jsou jen v plánu Pro. Stejnou službu každý měsíc fakturuješ přes [pravidelné faktury](/pravidelne-fakturace) a po splatnosti mohou odejít automatické upomínky. Ve Free plánu máš neomezeně faktur pro až 5 klientů, bez těchto Pro funkcí.' },
      ],
      faq: [['Kolik faktur můžu vystavit zdarma?', 'Ve Free plánu neomezeně, pro až 5 různých klientů.'], ['Připojuje se Fakturo přímo k bance?', 'Párování funguje nahráním bankovního výpisu. Navržené shody nejdřív zkontroluješ a potvrdíš.'], ['Potřebuju něco instalovat?', 'Ne. Faktury otevřeš v prohlížeči na počítači i v mobilu.']],
    },
    en: {
      title: 'Online invoicing: clients, invoices and payments | Fakturo',
      description: 'Create online invoices, save your clients and keep track of payments. Download PDFs and match bank statement payments. Free for up to 5 clients.',
      heading: 'Online invoices and payment tracking',
      intro: 'Invoices in your inbox. Payments at the bank. Due dates in your head. Keep them together and see what has been paid.',
      blocks: [
        { t: 'h2', text: 'Spend less time on the next invoice' },
        { t: 'ul', items: ['Save a client and select them next time.', 'Keep invoice numbers in order.', 'Send a PDF or share an invoice link.'] },
        { t: 'h2', text: 'Check payments in one place' },
        { t: 'p', text: 'Upload a bank statement, review suggested matches and confirm them. For repeat billing and automatic reminders, see the Pro plan in [pricing](/en/cenik).' },
      ],
      faq: [['How many free invoices can I create?', 'Unlimited invoices for up to 5 clients on the Free plan.'], ['Is bank matching automatic?', 'You upload a statement, review the suggested matches and confirm them. There is no direct bank connection.']],
    },
  },
  'faktura-online-zdarma': {
    cs: {
      title: 'Faktura online zdarma s QR platbou | Fakturo',
      description: 'Faktura online zdarma bez registrace. Stáhni PDF s QR platbou, nebo si založ Free účet pro neomezeně faktur až pro 5 klientů. Bez platební karty.',
      heading: 'Faktura online zdarma s QR platbou',
      intro: 'Potřebuješ vystavit fakturu a nechceš za ni platit? Otevři generátor, vyplň údaje a stáhni PDF bez registrace. Účet zdarma se hodí, až budeš fakturovat opakovaně.',
      blocks: [
        { t: 'h2', text: 'Faktura zdarma ve třech krocích' },
        { t: 'ul', items: ['**Údaje** — vyplň dodavatele a odběratele. U české firmy můžeš podle IČO načíst název a adresu z ARESu; načtené údaje zkontroluj.', '**Položky** — popiš práci nebo zboží, množství a cenu. Součty se dopočítají.', '**PDF** — zkontroluj doklad a stáhni ho. Když vyplníš platný IBAN, PDF obsahuje i QR platbu.'] },
        { t: 'p', text: 'Začni rovnou v [generátoru faktur](/generator). Podrobný postup je v návodu [jak vystavit fakturu online](/vystavit-fakturu-online).' },
        { t: 'h2', text: 'Bez účtu nebo s účtem zdarma' },
        { t: 'ul', items: ['**Generátor bez registrace** — vyplníš doklad a stáhneš PDF. Rozepsané údaje zůstanou dočasně v tomto prohlížeči na 24 hodin; můžeš je kdykoliv vymazat.', '**Free účet** — faktury a klienti zůstávají na jednom místě. Neomezeně faktur pro až 5 klientů.', '**Bez účtu se nic neukládá natrvalo** — historii faktur, uložené klienty a přehled úhrad má jen účet.'] },
        { t: 'h2', text: 'Co je zdarma a co už v placeném plánu' },
        { t: 'p', text: 'Free účet zahrnuje PDF, odesílání e-mailem a párování plateb z výpisu. Víc než 5 klientů, cizí měny a účetní exporty jsou od Startu. Pravidelné faktury a automatické upomínky přidává Pro. Všechny rozdíly najdeš v [ceníku](/cenik).' },
        { t: 'h2', text: 'Vyber si podle toho, jak fakturuješ' },
        { t: 'p', text: 'Jedna zakázka? Stačí [generátor faktur](/generator). Víc zakázek každý měsíc? Hodí se uložená historie a přehled úhrad. S výběrem nástroje pomůže [srovnání fakturace zdarma v roce 2026](/blog/faktura-online-zdarma-srovnani-2026).' },
      ],
      faq: [['Je faktura online opravdu zdarma?', 'Ano. Jednorázové PDF v generátoru je zdarma bez registrace. Free účet je také zdarma a umožňuje neomezeně faktur pro až 5 klientů.'], ['Je Free jen zkušební verze?', 'Ne. Free plán není časově omezený. Je omezený počtem různých klientů, ne počtem faktur.'], ['Musím zadat platební kartu?', 'Ne. Generátor ani Free plán platební kartu nevyžadují.']],
    },
    en: {
      title: 'Free online invoice without signing up | Fakturo',
      description: 'Create a free online invoice and download a PDF without signing up. Or save unlimited invoices for up to 5 clients with a Free account. No card needed.',
      heading: 'Free online invoice without signing up',
      intro: 'Need an invoice without paying for software? Download a one-off PDF or create a free account for your next projects.',
      blocks: [
        { t: 'h2', text: 'Two ways to start free' },
        { t: 'ul', items: ['No account: fill in the generator and download a PDF.', 'Free account: save unlimited invoices for up to 5 clients.', 'Add a valid IBAN to include payment details in a QR code.'] },
        { t: 'h2', text: 'Know what is included' },
        { t: 'p', text: 'Free includes PDFs, email delivery and statement matching. Start adds unlimited clients and exports. Pro adds recurring invoices and automatic reminders. Compare the [plans](/en/cenik).' },
      ],
      faq: [['Is Free a trial?', 'No. The Free plan has no time limit. It supports up to 5 different clients with unlimited invoices.'], ['Do I need a payment card?', 'No. Neither the generator nor the Free plan needs a payment card.']],
    },
  },
  'vystavit-fakturu-online': {
    cs: {
      title: 'Jak vystavit fakturu online: postup krok za krokem | Fakturo',
      description: 'Praktický postup ve Fakturu. Vyber typ dokladu, doplň firmu podle IČO, přidej položky a stáhni fakturu jako PDF s QR platbou.',
      heading: 'Jak vystavit fakturu online ve Fakturu',
      intro: 'Máš hotovo a chceš poslat první fakturu? Připrav si údaje, otevři formulář a stáhni PDF. Bez tabulek a ručního počítání.',
      blocks: [
        { t: 'h2', text: 'Co si připravit' },
        { t: 'ul', items: ['Své jméno nebo firmu, adresu, IČO a bankovní účet.', 'Údaje odběratele a domluvenou splatnost.', 'Popis dodané práce nebo zboží, množství a cenu.', 'Pokud jsi plátce DPH, také DIČ, DUZP a správnou sazbu.'] },
        { t: 'h2', text: 'Jak fakturu vystavit' },
        { t: 'ol', items: ['Otevři [generátor](/generator) a zvol typ dokladu i režim DPH.', 'Vyplň dodavatele a odběratele. České firmy můžeš doplnit podle IČO.', 'Zadej číslo faktury, data a položky. Přidej IBAN pro QR platbu.', 'Zkontroluj údaje a stáhni PDF. Soubor pošli klientovi e-mailem.'] },
        { t: 'h2', text: 'Před odesláním poslední kontrola' },
        { t: 'ul', items: ['Odběratel: správný název, adresa a IČO.', 'Číslo faktury navazuje na tvoji číselnou řadu.', 'Datum vystavení a splatnost odpovídají domluvě.', 'Položky, ceny a celková částka sedí.', 'Číslo účtu a variabilní symbol jsou správně.'] },
        { t: 'p', text: 'Co musí faktura obsahovat, shrnuje přehled [náležitostí faktury](/blog/nalezitosti-faktury). Volbu variabilního symbolu vysvětluje článek [variabilní symbol](/blog/variabilni-symbol). V návodu [jak vystavit fakturu jako OSVČ](/blog/jak-vystavit-fakturu) najdeš i pravidla pro splatnost, číslování a archivaci. Další doklady si usnadníš uložením klientů do účtu.' },
      ],
      faq: [['Můžu vystavit fakturu jako neplátce DPH?', 'Ano. Ve formuláři vypni režim plátce DPH. Na dokladu pak nebude vyčíslená daň.'], ['Musím na fakturu dát razítko?', 'Ne. Razítko není povinnou náležitostí běžné faktury.'], ['Co si připravit před vystavením faktury?', 'Připrav si údaje dodavatele a odběratele, popis a ceny položek, splatnost a platební údaje. Před stažením zkontroluj celý doklad.']],
    },
    en: {
      title: 'How to create an invoice online | Fakturo',
      description: 'Create your first invoice online. Add business details, a client and items. Check the totals and download a PDF with payment details. No sign-up needed.',
      heading: 'How to create an invoice online',
      intro: 'Ready to send your first invoice? Gather your details, open the form and download a PDF. No spreadsheet or manual sums.',
      blocks: [
        { t: 'h2', text: 'Have your details ready' },
        { t: 'ul', items: ['Your business name, address and payment account.', 'Client details and the agreed due date.', 'A description of the work, quantity, price and applicable VAT details.'] },
        { t: 'h2', text: 'Create your invoice' },
        { t: 'ol', items: ['Open the [generator](/en/generator) and choose your document type.', 'Fill in your business and client details.', 'Add an invoice number, dates, items and payment details.', 'Check everything, download the PDF and send it to your client.'] },
      ],
      faq: [['Can I invoice without VAT?', 'Yes. Turn off the VAT payer option if you are not VAT registered.'], ['What information do I need to prepare?', 'Have the supplier and customer details, item descriptions, prices, due date and payment details ready. Review the invoice before downloading it.']],
    },
  },
}
