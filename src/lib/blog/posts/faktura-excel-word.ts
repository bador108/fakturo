import type { Post } from '../types'

export const fakturaExcelWord: Post = {
  slug: 'faktura-excel-word',
  title: 'Faktura v Excelu a Wordu se šablonou zdarma',
  seoTitle: 'Faktura v Excelu a Wordu: šablona zdarma ke stažení (2026) – Fakturo',
  description:
    'Šablona faktury v Excelu se vzorci a ve Wordu ke stažení zdarma, pro plátce i neplátce DPH. Jak ji vyplnit, uložit do PDF a kdy je rychlejší faktura online.',
  category: 'Šablony a nástroje',
  published: '2026-10-13',
  related: ['vzor-faktury', 'cislovani-faktur', 'fakturacni-program-pro-osvc'],
  blocks: [
    {
      t: 'p',
      text: 'Fakturu v Excelu nebo Wordu zná skoro každý, kdo začínal podnikat. Je zdarma a nic se neinstaluje. Tady jsou šablony, které obsahují všechny povinné údaje a v Excelu i samy počítají. Stejné soubory najdeš i na stránce [šablon faktur](/sablony-faktur), spolu se zálohovou fakturou a vzorem v PDF.',
    },
    {
      t: 'downloads',
      title: 'Šablony faktury ke stažení zdarma',
      items: [
        { href: '/blog/vzory/vzor-faktury-neplatce-dph.xlsx', label: 'Faktura neplátce DPH v Excelu', format: 'Excel' },
        { href: '/blog/vzory/vzor-faktury-platce-dph.xlsx', label: 'Faktura plátce DPH v Excelu (s rekapitulací DPH)', format: 'Excel' },
        { href: '/blog/vzory/vzor-faktury-neplatce-dph.docx', label: 'Faktura neplátce DPH ve Wordu', format: 'Word' },
        { href: '/blog/vzory/vzor-faktury-platce-dph.docx', label: 'Faktura plátce DPH ve Wordu', format: 'Word' },
      ],
    },
    { t: 'h2', text: 'Co šablony obsahují' },
    {
      t: 'ul',
      items: [
        'Dodavatele a odběratele s IČO, u plátce i DIČ',
        'Číslo faktury, datum vystavení a splatnosti, u plátce i DUZP',
        'Bankovní účet, variabilní symbol a způsob platby',
        'Tabulku na deset položek s množstvím, jednotkou a cenou',
        'V Excelu automatický součet a u plátce rekapitulaci DPH pro sazby 21 %, 12 % a 0 %',
        'U neplátce poznámku, že dodavatel není plátcem DPH',
      ],
    },
    { t: 'h2', text: 'Jak vyplnit fakturu v Excelu' },
    {
      t: 'ol',
      items: [
        'Přepiš ukázkové údaje dodavatele a odběratele. Název a adresu firmy najdeš podle IČO v registru ARES.',
        'Dej faktuře číslo, které navazuje na předchozí, a stejné číslo použij jako variabilní symbol. Víc v článku [číslování faktur](/blog/cislovani-faktur).',
        'Vyplň datum vystavení. Splatnost se dopočítá na 14 dní, můžeš ji přepsat.',
        'Zapiš položky. Plátce u každé vybere sazbu DPH: 21 %, 12 % nebo 0 %.',
        'Součty a DPH se spočítají samy. Na druhém listu šablony najdeš stručný návod.',
      ],
    },
    { t: 'h2', text: 'Faktura ve Wordu' },
    {
      t: 'p',
      text: 'Word nepočítá, takže součty a DPH musíš spočítat a přepsat sám. Před odesláním je zkontroluj, nejčastější chybou ve wordových fakturách je součet, který nesedí s položkami. Pomoct ti může [kalkulačka DPH](/kalkulacka-dph).',
    },
    { t: 'h2', text: 'Jak uložit fakturu do PDF' },
    {
      t: 'ul',
      items: [
        '**Excel a Word**: Soubor → Uložit jako → typ souboru PDF, nebo Soubor → Exportovat → PDF',
        '**Google Tabulky a Dokumenty**: Soubor → Stáhnout → Dokument PDF',
        '**LibreOffice**: Soubor → Exportovat jako → Exportovat jako PDF',
        '**Mac (Numbers a Pages)**: Soubor → Exportovat do → PDF',
      ],
    },
    {
      t: 'p',
      text: 'Klientovi posílej vždy PDF, ne soubor .xlsx nebo .docx. PDF nejde omylem přepsat a otevře se na každém zařízení. Jak napsat průvodní e-mail, popisuje článek [jak poslat fakturu e-mailem](/blog/jak-poslat-fakturu-emailem).',
    },
    { t: 'h2', text: 'Nejčastější chyby v šablonách' },
    {
      t: 'ul',
      items: [
        'Zkopírovaná minulá faktura, ve které zůstalo staré číslo nebo datum',
        'Neaktuální adresa odběratele',
        'Součet ve Wordu, který nesedí s položkami',
        'Chybějící variabilní symbol, takže se platba nespáruje',
        'Neplátce, který v šabloně nechal vyčíslenou DPH',
      ],
    },
    { t: 'h2', text: 'Excel nebo faktura online' },
    {
      t: 'p',
      text: 'Šablona stačí na pár faktur ročně. Jakmile fakturuješ pravidelně, vyplatí se online nástroj. Údaje o firmě doplní podle IČO, čísla přidělí sám, přidá na fakturu QR platbu a hlídá, kdo zaplatil. Jednorázovou fakturu vystavíš v [generátoru faktur](/faktura-online-zdarma) zdarma a bez registrace.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Kde stáhnu šablonu faktury v Excelu zdarma?', a: 'Nahoře v tomto článku, pro plátce i neplátce DPH. Excelová šablona sama sečte položky a spočítá DPH.' },
        { q: 'Funguje šablona v Google Tabulkách nebo LibreOffice?', a: 'Ano. Šablona používá jen běžné vzorce, které Google Tabulky i LibreOffice umí.' },
        { q: 'Můžu fakturu poslat jako soubor Word nebo Excel?', a: 'Můžeš, ale lepší je PDF. Nedá se omylem upravit a otevře se na každém zařízení.' },
        { q: 'Jde do faktury v Excelu přidat QR platbu?', a: 'Jednoduše ne. Fakturu s QR platbou vytvoříš v [generátoru faktur](/faktura-online-zdarma), kde se QR kód doplní sám podle čísla účtu, částky a variabilního symbolu.' },
        { q: 'Je faktura z Wordu nebo Excelu platná?', a: 'Ano, pokud obsahuje všechny povinné údaje. Na nástroji, ve kterém fakturu vytvoříš, nezáleží.' },
      ],
    },
    {
      t: 'tip',
      title: 'Bez šablon a přepisování',
      text: 'Ve Fakturu vyplníš klienta jednou a další faktury vystavíš za pár vteřin. Číslo, DPH, QR platbu i splatnost hlídá aplikace. Neomezeně faktur pro až 5 klientů je [zdarma](/sign-up).',
    },
  ],
}
