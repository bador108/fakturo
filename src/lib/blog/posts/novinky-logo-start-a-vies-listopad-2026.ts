import type { Post } from '../types'
import { VIES_CHECK } from '../sources'

export const novinkyLogoStartVies: Post = {
  slug: 'novinky-logo-start-a-vies-listopad-2026',
  title: 'Logo od Startu a ověření DIČ ve VIES',
  seoTitle: 'Novinky Fakturo: logo od Startu a VIES pro všechny | Fakturo',
  description:
    'Ve Fakturu je logo na faktuře od plánu Start a ověření EU DIČ ve VIES pro všechny tarify včetně Free. Jak to funguje a na co si dát pozor.',
  answer:
    'Ve Fakturu je logo na faktuře od plánu Start a ověření EU DIČ odběratele ve VIES pro všechny tarify včetně Free. Logo se nahraje u profilu dodavatele a objeví se na PDF i veřejném odkazu faktury. Ostatní výhody plánu Pro zůstávají beze změny.',
  category: 'Šablony a nástroje',
  published: '2026-11-06',
  noindex: true,
  related: ['faktura-do-zahranici', 'faktura-online-zdarma-srovnani-2026', 'qr-platba-na-fakture'],
  sources: [{ ...VIES_CHECK, checked: '2026-11-06' }],
  blocks: [
    {
      t: 'p',
      text: 'Do Faktura jsme nasadili dvě praktické novinky: **logo na faktuře od plánu Start** a **ověření DIČ odběratele v systému VIES** pro všechny tarify včetně Free. Ostatní výhody plánu Pro (pravidelné faktury, upomínky, šablony položek a víc profilů dodavatele) zůstávají beze změny. Podrobnosti k tarifům jsou v [ceníku](/cenik).',
    },
    { t: 'h2', text: 'Logo na faktuře od Startu' },
    {
      t: 'p',
      text: 'Logo si nahraješ u profilu dodavatele v Nastavení a objeví se na PDF i veřejném odkazu faktury. Funkce je součástí plánů **Start a Pro**. Na Free plánu logo není — Free dál nabízí neomezené faktury pro až 5 klientů, párování plateb z výpisu a další základní funkce.',
    },
    {
      t: 'ul',
      items: [
        'Start a Pro: nahrání loga a jeho použití na nových fakturách.',
        'Free: bez nahrání loga; dříve uložené logo na starších dokladech se při prohlížení PDF nemění.',
        'Víc profilů dodavatele, šablony položek, pravidelné faktury a automatické upomínky zůstávají v Pro.',
      ],
    },
    { t: 'h2', text: 'Ověření DIČ ve VIES' },
    {
      t: 'p',
      text: 'U DIČ odběratele v editoru faktury je tlačítko pro ověření v oficiálním systému [VIES Evropské komise](https://ec.europa.eu/taxation_customs/vies/). Výsledek uvidíš jako platné, neplatné, neplatný vstup, nebo dočasně nedostupné. Ověření je dostupné **ve Free, Start i Pro**.',
    },
    {
      t: 'tip',
      title: 'Nedostupnost VIES fakturu neblokuje',
      text: 'Když VIES neodpoví nebo hlásí výpadek, můžeš doklad stejně vystavit. Kontrola je pomůcka, ne povinná brána před uložením.',
    },
    {
      t: 'p',
      text: '**Platnost DIČ ve VIES sama neurčuje daňový režim.** Neplatný výsledek má víc možných příčin a neznamená automaticky, že odběratel nepodniká. U faktur do EU dál platí, že místo plnění, reverse charge a povinnosti vůči Finanční správě ověř podle konkrétního plnění — praktický postup je v článku [Faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    { t: 'h2', text: 'Co jsme ověřili a co ne' },
    {
      t: 'p',
      text: 'Po nasazení jsme v produkci read-only zkontrolovali veřejný ceník (logo u Startu) a API VIES na neplatný vstup a syntetická DIČ. **Nepotvrzujeme tu úplné E2E ověření:** přihlášené nahrání loga, vystavení faktury s logem ani pozitivní „valid“ odpověď VIES na oficiální produkční testovací DIČ jsme v produkci neprocházeli.',
    },
    {
      t: 'p',
      text: 'Jednorázovou fakturu bez účtu pořád vystavíš v [generátoru faktur](/faktura-online-zdarma). Účet s logem od Startu založíš [zdarma](/sign-up) a tarif zvolíš v [ceníku](/cenik).',
    },
    {
      t: 'faq',
      items: [
        {
          q: 'Je logo i ve Free plánu?',
          a: 'Ne. Logo na faktuře je od plánu Start. Free má jiné základní funkce, například neomezené faktury pro až 5 klientů.',
        },
        {
          q: 'Musí VIES projít, než vystavím fakturu?',
          a: 'Ne. Když je služba nedostupná nebo vrátí chybu, vystavení dokladu to neblokuje. Výsledek slouží jako orientační kontrola.',
        },
        {
          q: 'Znamená „platné DIČ ve VIES“, že můžu použít reverse charge?',
          a: 'Ne. Platnost DIČ sama o sobě neurčuje daňový režim. Záleží na druhu plnění, postavení odběratele a dalších podmínkách zákona o DPH.',
        },
      ],
    },
  ],
}
