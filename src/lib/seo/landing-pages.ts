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
  'faktura-online-zdarma': {
    // Rozšíření od Fakturo SEO (GSC 24. 11. 2026, bod 3): schválené úpravy title, heading, intro a cs.blocks.
    // Landing má převzít komerční dotazy po sloučení /generator a /faktura-online. Anglickou verzi neměnit
    // bez zvlášť dodaného textu. Žádný nový tenký článek ani nová URL.
    cs: {
      title: 'Faktura online zdarma bez registrace | Fakturo',
      description: 'Fakturace zdarma bez registrace. Vystav fakturu online, stáhni PDF s QR platbou, nebo si založ účet zdarma pro až 5 klientů. Bez karty.',
      heading: 'Faktura online zdarma bez registrace',
      // AI návrh intro – nutná lidská kontrola řádek po řádku (BRIEF-SEO-DEV.md bod 1.3).
      intro: 'Fakturu online zdarma vystavíš bez registrace a bez karty: vyplň formulář na této stránce a stáhni PDF s QR platbou. Jde o jednorázový doklad; rozepsané údaje zůstanou v tomto prohlížeči 24 hodin a můžeš je kdykoliv vymazat. Pro opakované zakázky je účet zdarma s neomezeným počtem faktur až pro 5 klientů. Rozdíly tarifů jsou v ceníku.',
      blocks: [
        { t: 'h2', text: 'Jak vystavit fakturu online zdarma krok za krokem' },
        { t: 'p', text: 'V generátoru vystavíš běžnou nebo zálohovou fakturu a stáhneš ji v PDF zdarma bez registrace. Formulář je přímo na této stránce, pod nadpisem. Podrobný postup je v návodu [jak vystavit fakturu](/blog/jak-vystavit-fakturu).' },
        { t: 'ol', items: ['**Údaje** — vyplň dodavatele a odběratele. U české firmy můžeš podle IČO načíst název a adresu z ARESu; načtené údaje zkontroluj.', '**Položky** — popiš práci nebo zboží, množství a cenu. Součty se dopočítají. Neplátce DPH nechá políčko Plátce DPH odškrtnuté, plátce ho zaškrtne a doplní také DIČ a datum uskutečnění zdanitelného plnění.', '**PDF** — zkontroluj číslo dokladu, splatnost, částku a platební údaje a stáhni doklad. Když vyplníš platný IBAN, PDF obsahuje i QR platbu.'] },
        // Skutečné snímky formuláře na této stránce, smyšlené údaje (Jana Nováková, Kavárna U Lípy s.r.o.).
        { t: 'figure', step: 1, src: '/screenshots/faktura-online-zdarma/krok-1-udaje.webp', width: 1600, height: 1545, alt: 'Formulář faktury online: typ dokladu Faktura, číslo 20260001, data vystavení a splatnosti, vyplněný dodavatel Jana Nováková s IČO a IBAN a odběratel Kavárna U Lípy s.r.o. načtený podle IČO z ARESu', caption: 'Krok 1: dodavatel a odběratel. Odběratele stačí najít podle IČO tlačítkem Doplnit z ARESu.' },
        { t: 'figure', step: 2, src: '/screenshots/faktura-online-zdarma/krok-2-polozky.webp', width: 1600, height: 765, alt: 'Položky faktury: Webdesign 20 000 Kč, UX konzultace 4 hodiny po 1 000 Kč a drobné úpravy 850 Kč, celkem 24 850 Kč, bez zaškrtnutého plátce DPH', caption: 'Krok 2: položky. Celková částka se počítá sama, neplátce nechá políčko Plátce DPH prázdné.' },
        { t: 'figure', step: 3, src: '/screenshots/faktura-online-zdarma/krok-3-stazeni-pdf.webp', width: 1600, height: 550, alt: 'Konec formuláře s tlačítkem Stáhnout PDF zdarma a nabídkou pokračovat s fakturou v účtu', caption: 'Krok 3: tlačítko Stáhnout PDF zdarma. Účet není potřeba.' },
        { t: 'figure', step: 3, src: '/screenshots/faktura-online-zdarma/hotove-pdf-qr.webp', width: 1400, height: 1456, alt: 'Hotová faktura v PDF č. 20260001 od Jany Novákové pro Kavárnu U Lípy s.r.o. na 24 850 Kč s bankovním účtem, variabilním symbolem, QR platbou a větou Dodavatel není plátcem DPH', caption: 'Takhle vypadá stažené PDF ze stejného formuláře. QR kód je vpravo vedle částky k úhradě.' },
        { t: 'p', text: '**Příklad položky.** Za tři hodiny úprav webu po 800 Kč zadej popis „Úpravy webu“, množství 3, jednotku hodina a cenu 800 Kč. U neplátce DPH je částka za tuto položku 2 400 Kč. Vyplněný doklad si můžeš prohlédnout ve [vzorech faktur](/blog/vzor-faktury).' },
        { t: 'h2', text: 'Bez účtu, nebo s účtem zdarma' },
        { t: 'ul', items: ['**Formulář bez registrace** — vyplníš doklad a stáhneš PDF. Rozepsané údaje zůstanou dočasně v tomto prohlížeči na 24 hodin; můžeš je kdykoliv vymazat.', '**Free účet** — faktury a klienti zůstávají na jednom místě. Neomezeně faktur pro až 5 klientů.', '**Bez účtu se nic neukládá natrvalo** — historii faktur, uložené klienty a přehled úhrad má jen účet.'] },
        { t: 'p', text: 'Jedna zakázka? Stačí formulář na této stránce. Víc zakázek každý měsíc? Hodí se uložená historie a přehled úhrad. Free účet zahrnuje PDF, odesílání e-mailem a párování plateb z výpisu. Víc než 5 klientů, cizí měny a účetní exporty jsou od Startu. Pravidelné faktury a automatické upomínky přidává Pro. Všechny rozdíly najdeš v [ceníku](/cenik). S výběrem nástroje pomůže [srovnání fakturačních programů](/blog/fakturacni-program-pro-osvc). Kdo hledá tarif [Fakturoid zdarma](/blog/fakturacni-program-pro-osvc) nebo [alternativu k Fakturoidu](/blog/fakturacni-program-pro-osvc), najde porovnání v tomtéž článku.' },
        { t: 'h2', text: 'Je faktura bez razítka a podpisu platná?' },
        { t: 'p', text: 'Ano. Razítko ani podpis zákon u faktury jako povinný údaj nevyžaduje. Povinné údaje daňového dokladu vyjmenovává § 29 zákona o DPH ([e-sbírka, zákon č. 235/2004 Sb.](https://www.e-sbirka.cz/sb/2004/235)) a razítko ani vlastnoruční podpis mezi nimi nejsou. Podnikatel na obchodní listině uvádí své jméno, sídlo a identifikační údaje podle § 435 občanského zákoníku ([e-sbírka, zákon č. 89/2012 Sb.](https://www.e-sbirka.cz/sb/2012/89)).' },
        { t: 'p', text: 'Podpisový záznam podle § 11 zákona o účetnictví ([e-sbírka, zákon č. 563/1991 Sb.](https://www.e-sbirka.cz/sb/1991/563)) patří k účetnímu dokladu a podepisuje ho osoba odpovědná za účetní případ a za jeho zaúčtování. Nemusí být vytištěný na PDF, které posíláš klientovi. Elektronickou fakturu můžeš poslat jako PDF, pokud s tím odběratel souhlasí. Co na fakturu patří, rozepisuje článek [náležitosti faktury](/blog/nalezitosti-faktury). Znění předpisů jsme porovnali 4. 12. 2026.' },
      ],
      faq: [['Je Free jen zkušební verze?', 'Ne. Tarif Zdarma není časově omezený a není to zkušební verze. Je omezený počtem různých klientů, ne počtem faktur: vystavíš neomezeně dokladů až pro 5 klientů, včetně PDF, odeslání e-mailem, QR platby a párování plateb z výpisu. Víc než 5 klientů, cizí měny a účetní exporty přidává Start, pravidelné faktury a automatické upomínky Pro.'], ['Musím zadat platební kartu?', 'Ne. Ani formulář na této stránce, ani tarif Zdarma platební kartu nevyžadují. Kartu zadáš, až když si sám objednáš placený plán Start nebo Pro. Jednorázové PDF stáhneš bez účtu. Pokud chceš faktury ukládat, založíš účet zdarma a kartu pořád nepotřebuješ.']],
    },
    en: {
      title: 'Free online invoice without signing up | Fakturo',
      description: 'Create a free online invoice and download a PDF without signing up. Or save unlimited invoices for up to 5 clients with a Free account. No card needed.',
      heading: 'Free online invoice without signing up',
      intro: 'Need an invoice without paying for software? Fill in the form below and download a one-off PDF, or create a free account for your next projects.',
      blocks: [
        { t: 'h2', text: 'Two ways to start free' },
        { t: 'ul', items: ['No account: fill in the form on this page and download a PDF.', 'Free account: save unlimited invoices for up to 5 clients.', 'Add a valid IBAN to include payment details in a QR code.'] },
        { t: 'h2', text: 'Know what is included' },
        { t: 'p', text: 'Free includes PDFs, email delivery and statement matching. Start adds unlimited clients and exports. Pro adds recurring invoices and automatic reminders. Compare the [plans](/en/cenik).' },
      ],
      faq: [['Is Free a trial?', 'No. The Free plan has no time limit. It supports up to 5 different clients with unlimited invoices.'], ['Do I need a payment card?', 'No. Neither the form on this page nor the Free plan needs a payment card.']],
    },
  },
}
