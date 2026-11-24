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
      intro: 'Potřebuješ fakturu online zdarma, bez registrace a bez karty? Vyplň formulář na této stránce a stáhni PDF s QR platbou. Jde o fakturaci zdarma pro jednorázový doklad. Až budeš fakturovat opakovaně, hodí se účet zdarma: neomezené faktury až pro 5 klientů. Rozdíl mezi účtem a jednorázovým PDF je níže; srovnání s jinými nástroji, včetně Fakturoidu, je v článku o fakturačním programu pro OSVČ.',
      blocks: [
        // Místa pro skutečné screenshoty z appky (nevkládat maketu ani AI obrázek, dokud majitel nepotvrdí aktuálnost):
        // 1. Vyplněný veřejný generátor — public/blog/ui/generator-formular.png
        // 2. Stažené PDF s QR platbou — public/blog/ui/faktura-pdf-qr.png
        // 3. Volitelně seznam faktur v účtu — public/landing/app/invoices-desktop.webp
        { t: 'h2', text: 'Faktura zdarma ve třech krocích' },
        { t: 'ul', items: ['**Údaje** — vyplň dodavatele a odběratele. U české firmy můžeš podle IČO načíst název a adresu z ARESu; načtené údaje zkontroluj.', '**Položky** — popiš práci nebo zboží, množství a cenu. Součty se dopočítají.', '**PDF** — zkontroluj doklad a stáhni ho. Když vyplníš platný IBAN, PDF obsahuje i QR platbu.'] },
        { t: 'p', text: 'Formulář je přímo na této stránce, pod nadpisem. Podrobný postup je v návodu [jak vystavit fakturu](/blog/jak-vystavit-fakturu).' },
        { t: 'h2', text: 'Bez účtu nebo s účtem zdarma' },
        { t: 'ul', items: ['**Formulář bez registrace** — vyplníš doklad a stáhneš PDF. Rozepsané údaje zůstanou dočasně v tomto prohlížeči na 24 hodin; můžeš je kdykoliv vymazat.', '**Free účet** — faktury a klienti zůstávají na jednom místě. Neomezeně faktur pro až 5 klientů.', '**Bez účtu se nic neukládá natrvalo** — historii faktur, uložené klienty a přehled úhrad má jen účet.'] },
        { t: 'h2', text: 'Co je zdarma a co už v placeném plánu' },
        { t: 'p', text: 'Free účet zahrnuje PDF, odesílání e-mailem a párování plateb z výpisu. Víc než 5 klientů, cizí měny a účetní exporty jsou od Startu. Pravidelné faktury a automatické upomínky přidává Pro. Všechny rozdíly najdeš v [ceníku](/cenik).' },
        { t: 'h2', text: 'Vyber si podle toho, jak fakturuješ' },
        { t: 'p', text: 'Jedna zakázka? Stačí formulář na této stránce. Víc zakázek každý měsíc? Hodí se uložená historie a přehled úhrad. S výběrem nástroje pomůže [srovnání fakturačních programů](/blog/fakturacni-program-pro-osvc). Kdo hledá tarif [Fakturoid zdarma](/blog/fakturacni-program-pro-osvc) nebo [alternativu k Fakturoidu](/blog/fakturacni-program-pro-osvc), najde porovnání v tomtéž článku.' },
      ],
      faq: [['Je Free jen zkušební verze?', 'Ne. Free plán není časově omezený. Je omezený počtem různých klientů, ne počtem faktur.'], ['Musím zadat platební kartu?', 'Ne. Formulář ani Free plán platební kartu nevyžadují.']],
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
