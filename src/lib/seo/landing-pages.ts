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
  'faktura-online': {
    cs: {
      title: 'Faktura online pro OSVČ: PDF s QR platbou | Fakturo',
      description: 'Faktura online bez přepisování. Vyplň IČO, přidej položky a stáhni PDF s QR platbou. Jednorázově bez registrace, pro další faktury účet zdarma.',
      heading: 'Faktura online pro tvoji zakázku',
      intro: 'Dodělej práci. Vystav fakturu. Pošli ji klientovi. Ve Fakturu máš PDF s QR platbou bez instalace a bez hledání poslední šablony.',
      blocks: [
        { t: 'h2', text: 'Od IČO k hotovému PDF' },
        { t: 'ol', items: ['Zadej své IČO a IČO klienta. U české firmy spusť vyhledání v ARES a zkontroluj výsledek.', 'Přidej práci nebo zboží, cenu a splatnost. Součty a DPH se spočítají samy.', 'Zkontroluj údaje a stáhni PDF. S vyplněným IBAN přidáš i QR platbu.'] },
        { t: 'h2', text: 'Jedna faktura teď. Přehled o dalších potom.' },
        { t: 'p', text: 'Potřebuješ jen jeden doklad? [Generátor faktur](/generator) funguje bez registrace. Když fakturuješ pravidelně, ulož si klienty do účtu. Ve Free plánu máš neomezeně faktur pro až 5 klientů.' },
        { t: 'h2', text: 'Pro plátce i neplátce DPH' },
        { t: 'p', text: 'Zvolíš svůj režim DPH a formulář se přizpůsobí. Neplátce daň nevyčísluje, plátce doplní DIČ, DUZP a sazby. Než fakturu odešleš, projdi si [povinné náležitosti](/blog/nalezitosti-faktury).' },
      ],
      faq: [
        ['Můžu vystavit fakturu online bez registrace?', 'Ano. V generátoru vyplníš údaje a stáhneš PDF zdarma. Účet potřebuješ pro ukládání faktur a přehled plateb.'],
        ['Bude mít faktura QR platbu?', 'Ano, když vyplníš platný IBAN. QR kód obsahuje platební údaje, částku a variabilní symbol.'],
        ['Co když mám víc než 5 klientů?', 'Pro neomezený počet klientů je plán Start za 99 Kč měsíčně při měsíční platbě. Podrobnosti najdeš v ceníku.'],
      ],
    },
    en: {
      title: 'Online invoice: PDF with payment details | Fakturo',
      description: 'Create an online invoice, add your items and download a PDF with payment details. No sign-up for a one-off invoice. A free account for repeat invoicing.',
      heading: 'An online invoice for your next project',
      intro: 'Finish the work. Create the invoice. Send it to your client. Get a clean PDF without installing software or looking for your last template.',
      blocks: [
        { t: 'h2', text: 'From client details to a PDF' },
        { t: 'ol', items: ['Enter your business and client details.', 'Add items, prices and a due date. Totals and VAT are calculated for you.', 'Check the details and download your invoice. Add a valid IBAN for a payment QR code.'] },
        { t: 'h2', text: 'One invoice or a lasting record' },
        { t: 'p', text: 'Use the [invoice generator](/en/generator) without signing up. For regular work, create a free account and keep unlimited invoices for up to 5 clients.' },
      ],
      faq: [['Do I need an account?', 'No. You can download a one-off PDF without signing up. An account lets you save invoices and track payments.'], ['Does it work on mobile?', 'Yes. Fakturo runs in your browser on your phone or computer.']],
    },
  },
  'faktury-online': {
    cs: {
      title: 'Faktury online: klienti, historie a úhrady | Fakturo',
      description: 'Vystavuj faktury online a měj přehled o úhradách. Ulož si klienty, stáhni PDF a spáruj platby z výpisu. Free plán pro až 5 klientů zdarma.',
      heading: 'Faktury, klienti a úhrady na jednom místě',
      intro: 'Faktury v e-mailu. Platby v bance. Splatnosti v hlavě. Dej si je na jedno místo a hned uvidíš, co už je zaplacené.',
      blocks: [
        { t: 'h2', text: 'Míň přepisování u každé další faktury' },
        { t: 'ul', items: ['Ulož si klienta a příště ho jen vyber.', 'Čísla faktur na sebe navazují. Nemusíš kontrolovat poslední soubor.', 'PDF pošli e-mailem nebo klientovi nasdílej odkaz na fakturu.'] },
        { t: 'h2', text: 'Platby z výpisu místo ručního hledání' },
        { t: 'p', text: 'Nahraj bankovní výpis a zkontroluj navržené shody. Až je potvrdíš, faktury se označí jako zaplacené. Jak na to, ukazuje [párování plateb z bankovního výpisu](/blog/parovani-plateb-z-bankovniho-vypisu).' },
        { t: 'h2', text: 'Když se faktury opakují' },
        { t: 'p', text: 'Stejná služba každý měsíc? V plánu Pro nastavíš [pravidelné faktury](/pravidelne-fakturace) a automatické upomínky. Pro začátek máš ve Free plánu neomezeně faktur pro až 5 klientů.' },
      ],
      faq: [['Kolik faktur můžu vystavit zdarma?', 'Ve Free plánu neomezeně, pro až 5 různých klientů.'], ['Připojuje se Fakturo přímo k bance?', 'Párování funguje nahráním bankovního výpisu. Navržené shody nejdřív zkontroluješ a potvrdíš.'], ['Potřebuju něco instalovat?', 'Ne. Faktury otevřeš v prohlížeči na počítači i v mobilu.']],
    },
    en: {
      title: 'Online invoices: clients, history and payments | Fakturo',
      description: 'Create online invoices, save your clients and keep track of payments. Download PDFs and match bank statement payments. Free for up to 5 clients.',
      heading: 'Invoices, clients and payments in one place',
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
  'online-fakturace': {
    cs: {
      title: 'Online fakturace pro OSVČ od dokladu po úhradu | Fakturo',
      description: 'Online fakturace pro OSVČ bez zbytečných kroků. Faktury, QR platby a párování úhrad na jednom místě. Začni zdarma a další funkce přidej, až je potřebuješ.',
      heading: 'Online fakturace od vystavení po účetní',
      intro: 'Fakturo je online fakturace pro OSVČ a malé firmy. Od prvního PDF po pravidelné zakázky. Vybereš si, co potřebuješ právě teď.',
      blocks: [
        { t: 'h2', text: 'Od vystavení po zaplacení' },
        { t: 'ol', items: ['Vyber klienta, přidej položky a vystav fakturu.', 'Pošli PDF nebo odkaz. Klient zaplatí přes QR kód.', 'Nahraj výpis z banky, zkontroluj shody a potvrď úhrady.'] },
        { t: 'h2', text: 'Plán podle tvého podnikání' },
        { t: 'ul', items: ['**Zdarma** — neomezeně faktur pro až 5 klientů, PDF, QR platba a párování z výpisu.', '**Start** — neomezení klienti, cizí měny, výdaje a exporty pro účetní. Za 99 Kč měsíčně při měsíční platbě.', '**Pro** — navíc pravidelné faktury, upomínky a šablony položek. Za 249 Kč měsíčně při měsíční platbě.'] },
        { t: 'h2', text: 'Podklady pro účetní bez přepisování' },
        { t: 'p', text: 'Od plánu Start vyexportuješ faktury pro Pohodu, jako ISDOC nebo UBL. Účetní můžeš dát i odkaz jen pro čtení. Postup najdeš v návodu [jak poslat fakturu účetní](/blog/jak-poslat-fakturu-ucetni).' },
      ],
      faq: [['Pro koho je online fakturace Fakturo?', 'Pro OSVČ, freelancery a malé firmy, které chtějí vystavovat faktury a mít přehled o platbách.'], ['Je potřeba platební karta?', 'Pro Free plán platební kartu nepotřebuješ.'], ['Jsou upomínky součástí Free plánu?', 'Automatické upomínky a pravidelné faktury jsou v plánu Pro. Free plán zahrnuje vystavování faktur a párování plateb z výpisu.']],
    },
    en: {
      title: 'Online invoicing for freelancers and small businesses | Fakturo',
      description: 'Online invoicing for freelancers and small businesses. Create PDFs, track payments and share records with your accountant. Start with a free account.',
      heading: 'Online invoicing from creation to accounting',
      intro: 'From your first invoice to repeat clients. Fakturo keeps invoicing simple. Add more tools when your business needs them.',
      blocks: [
        { t: 'h2', text: 'Create, send and track' },
        { t: 'ol', items: ['Select a client and add your items.', 'Send a PDF or an invoice link.', 'Upload a bank statement, review matches and confirm payments.'] },
        { t: 'h2', text: 'Choose the tools you need' },
        { t: 'p', text: 'Free includes unlimited invoices for up to 5 clients. Start adds unlimited clients and accounting exports. Pro adds recurring invoices and automatic reminders. See [all plans](/en/cenik).' },
      ],
      faq: [['Who is Fakturo for?', 'Freelancers and small businesses that want to create invoices and track payments in a browser.'], ['Do I need a payment card?', 'No card is needed for the Free plan.']],
    },
  },
  'faktura-online-zdarma': {
    cs: {
      title: 'Faktura online zdarma bez registrace | Fakturo',
      description: 'Faktura online zdarma bez registrace. Stáhni PDF s QR platbou, nebo si založ Free účet pro neomezeně faktur až pro 5 klientů. Bez platební karty.',
      heading: 'Faktura online zdarma bez registrace',
      intro: 'Potřebuješ vystavit fakturu a nechceš za ni platit? Vyber si jednorázové PDF bez registrace, nebo účet zdarma pro další zakázky.',
      blocks: [
        { t: 'h2', text: 'Bez účtu nebo s účtem zdarma' },
        { t: 'ul', items: ['**Generátor bez registrace** — vyplníš doklad a stáhneš PDF. Rozepsané údaje zůstanou dočasně v tomto prohlížeči na 24 hodin; můžeš je kdykoliv vymazat.', '**Free účet** — faktury a klienti zůstávají na jednom místě. Neomezeně faktur pro až 5 klientů.', '**QR platba v obou variantách** — s platným IBAN klient nemusí přepisovat účet a částku.'] },
        { t: 'h2', text: 'Co je zdarma a co už v placeném plánu' },
        { t: 'p', text: 'Free účet zahrnuje PDF, odesílání e-mailem a párování plateb z výpisu. Neomezení klienti, cizí měny a účetní exporty jsou od Startu. Pravidelné faktury a automatické upomínky přidává Pro. Všechny rozdíly najdeš v [ceníku](/cenik).' },
        { t: 'h2', text: 'Vyber si podle toho, jak fakturuješ' },
        { t: 'p', text: 'Jedna zakázka? Stačí [generátor faktur](/generator). Víc zakázek každý měsíc? Hodí se uložená historie a přehled úhrad. S výběrem nástroje pomůže [srovnání fakturace zdarma v roce 2026](/blog/faktura-online-zdarma-srovnani-2026).' },
      ],
      faq: [['Je faktura online opravdu zdarma?', 'Ano. Jednorázové PDF v generátoru je zdarma bez registrace. Free účet je také zdarma a umožňuje neomezeně faktur pro až 5 klientů.'], ['Je Free jen zkušební verze?', 'Ne. Free plán není časově omezený. Je omezený počtem různých klientů, ne počtem faktur.'], ['Musím zadat platební kartu?', 'Ne. Generátor ani Free plán platební kartu nevyžadují.']],
    },
    en: {
      title: 'Free online invoice without signing up | Fakturo',
      description: 'Create a free online invoice and download a PDF without signing up. Or save unlimited invoices for up to 5 clients with a Free account. No card needed.',
      heading: 'A free online invoice without signing up',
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
      title: 'Vystavit fakturu online: údaje, kontrola a PDF | Fakturo',
      description: 'Potřebuješ vystavit fakturu online? Připrav IČO, údaje klienta a položky. Fakturo dopočítá součty a připraví PDF s QR platbou. Zdarma bez registrace.',
      heading: 'Vystav svou první fakturu online',
      intro: 'Máš hotovo a chceš poslat první fakturu? Připrav si údaje, otevři formulář a stáhni PDF. Bez tabulek a ručního počítání.',
      blocks: [
        { t: 'h2', text: 'Co si připravit' },
        { t: 'ul', items: ['Své jméno nebo firmu, adresu, IČO a bankovní účet.', 'Údaje odběratele a domluvenou splatnost.', 'Popis dodané práce nebo zboží, množství a cenu.', 'Pokud jsi plátce DPH, také DIČ, DUZP a správnou sazbu.'] },
        { t: 'h2', text: 'Jak fakturu vystavit' },
        { t: 'ol', items: ['Otevři [generátor](/generator) a zvol typ dokladu i režim DPH.', 'Vyplň dodavatele a odběratele. České firmy můžeš doplnit podle IČO.', 'Zadej číslo faktury, data a položky. Přidej IBAN pro QR platbu.', 'Zkontroluj údaje a stáhni PDF. Soubor pošli klientovi e-mailem.'] },
        { t: 'h2', text: 'Před odesláním poslední kontrola' },
        { t: 'p', text: 'Sedí účet, cena a odběratel? Navazuje číslo faktury na tvoji řadu? Kompletní postup najdeš v návodu [jak vystavit fakturu online](/blog/jak-vystavit-fakturu). Další doklady si usnadníš uložením klientů do účtu.' },
      ],
      faq: [['Můžu vystavit fakturu jako neplátce DPH?', 'Ano. Ve formuláři vypni režim plátce DPH. Na dokladu pak nebude vyčíslená daň.'], ['Musím na fakturu dát razítko?', 'Ne. Razítko není povinnou náležitostí běžné faktury.'], ['Jak si vystavení faktury usnadním?', 'Připrav si údaje klienta, položky, cenu a platební údaje. V účtu můžeš příště vybrat uloženého klienta. Před stažením vždy zkontroluj celý doklad.']],
    },
    en: {
      title: 'Create an invoice online: details, review and PDF | Fakturo',
      description: 'Create your first invoice online. Add business details, a client and items. Check the totals and download a PDF with payment details. No sign-up needed.',
      heading: 'Create your first invoice online',
      intro: 'Ready to send your first invoice? Gather your details, open the form and download a PDF. No spreadsheet or manual sums.',
      blocks: [
        { t: 'h2', text: 'Have your details ready' },
        { t: 'ul', items: ['Your business name, address and payment account.', 'Client details and the agreed due date.', 'A description of the work, quantity, price and applicable VAT details.'] },
        { t: 'h2', text: 'Create your invoice' },
        { t: 'ol', items: ['Open the [generator](/en/generator) and choose your document type.', 'Fill in your business and client details.', 'Add an invoice number, dates, items and payment details.', 'Check everything, download the PDF and send it to your client.'] },
      ],
      faq: [['Can I invoice without VAT?', 'Yes. Turn off the VAT payer option if you are not VAT registered.'], ['How can I make invoicing easier?', 'Have your client details, items, prices and payment details ready. With an account, select a saved client next time. Always review the full invoice before downloading it.']],
    },
  },
  'generator-faktur': {
    cs: {
      title: 'Generátor faktur: PDF a QR platba zdarma | Fakturo',
      description: 'Generátor faktur online zdarma. Vystav jednorázovou fakturu bez registrace, stáhni PDF a přidej QR platbu. Pro další faktury si ulož klienty do účtu.',
      heading: 'Co umí generátor faktur Fakturo',
      intro: 'Jednorázová faktura bez registrace. Vyplň dodavatele, klienta a položky. Stáhni PDF a s vyplněným IBANem přidej QR platbu. Před stažením zkontroluj celý doklad.',
      blocks: [
        { t: 'h2', text: 'Jak generátor faktur funguje' },
        { t: 'ol', items: ['Otevři formulář a zvol běžnou nebo zálohovou fakturu.', 'Vyplň údaje a položky. U české firmy zadej IČO, spusť vyhledání v ARES a zkontroluj údaje.', 'Doplň platný IBAN. QR kód převezme účet, částku a variabilní symbol.', 'Stáhni fakturu jako PDF a pošli ji klientovi.'] },
        { t: 'h2', text: 'Bez účtu, s dočasně rozepsaným dokladem' },
        { t: 'p', text: 'Generátor nepotřebuje registraci. Rozepsané údaje zůstávají dočasně v tomto prohlížeči na 24 hodin a můžeš je vymazat tlačítkem ve formuláři. Pro vytvoření PDF se odešlou ke zpracování. Do účtu se doklad uloží až po přihlášení, kontrole a potvrzení. Hotové PDF si stáhni. Pro další práci se hodí [faktury online s uloženými klienty](/faktury-online).' },
        { t: 'h2', text: 'Pro plátce, neplátce i zálohu' },
        { t: 'p', text: 'Režim DPH nastavíš ve formuláři. Potřebuješ jen vzor? Stáhni si [šablonu faktury v PDF, Wordu nebo Excelu](/blog/vzor-faktury). Jak vyplnit doklad a co zkontrolovat, vysvětluje [návod k vystavení faktury](/blog/jak-vystavit-fakturu).' },
      ],
      faq: [['Je generátor faktur zdarma i bez registrace?', 'Ano. Jednorázovou fakturu vytvoříš a stáhneš jako PDF zdarma. Platební kartu ani účet nepotřebuješ.'], ['Kdy bude na faktuře QR platba?', 'Když vyplníš platný IBAN. QR kód obsahuje platební údaje pro bankovní aplikaci klienta.'], ['Zůstanou moje faktury uložené?', 'Rozepsaný doklad zůstane v tomto prohlížeči na 24 hodin. Pro trvalou historii faktur a uložené klienty si založ účet. Do účtu se faktura uloží až po kontrole a potvrzení. Free plán umožňuje neomezeně faktur pro až 5 klientů.']],
    },
    en: {
      title: 'Free online invoice generator, no sign-up | Fakturo',
      description: 'Use the free online invoice generator for a one-off PDF. No registration, with VAT calculations and a payment QR code. Create an account to save invoices.',
      heading: 'What the Fakturo invoice generator can do',
      intro: 'A one-off invoice without signing up. Fill in your business, client and items. Download a PDF with payment details. Review the full invoice before downloading it.',
      blocks: [
        { t: 'h2', text: 'How the generator works' },
        { t: 'ol', items: ['Open the form and choose an invoice or advance invoice.', 'Enter your business, client, items and applicable VAT.', 'Add a valid IBAN to include a payment QR code.', 'Download the PDF and send it to your client.'] },
        { t: 'h2', text: 'No account, with temporary draft recovery' },
        { t: 'p', text: 'Your unfinished invoice stays in this browser for 24 hours and can be cleared from the form. Its details are sent for PDF processing. Sign in, review and explicitly save the invoice to keep it in an account. The Free plan supports unlimited invoices for up to 5 clients.' },
      ],
      faq: [['Is the generator free without registration?', 'Yes. Create and download a one-off invoice as a PDF without an account or a payment card.'], ['Will my invoice be saved?', 'Your unfinished invoice stays in this browser for 24 hours. Account history requires sign-in, review and explicit saving. You can clear the local draft from the form.'], ['Does the QR code work with every bank?', 'Support depends on your bank and the payment format. You can also use the account details printed on the invoice.']],
    },
  },
}
