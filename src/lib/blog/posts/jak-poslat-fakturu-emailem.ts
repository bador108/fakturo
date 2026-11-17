import type { Post } from '../types'

export const poslatFakturuEmailem: Post = {
  slug: 'jak-poslat-fakturu-emailem',
  title: 'Jak poslat fakturu e-mailem se vzorem průvodního textu',
  seoTitle: 'Jak poslat fakturu e-mailem: vzor e-mailu a předmětu zprávy – Fakturo',
  description:
    'Jak správně poslat fakturu e-mailem: formát přílohy, předmět zprávy, komu ji adresovat a co napsat do textu. Vzory průvodních e-mailů ke zkopírování česky i anglicky.',
  answer:
    'Faktura v PDF poslaná e-mailem je plnohodnotná, pokud s ní odběratel souhlasí, a souhlas může být i tichý. Podpis ani razítko zákon nevyžaduje. Důležité je, aby zpráva dorazila ke správnému člověku a obsahovala srozumitelný předmět i přílohu.',
  category: 'Platby a upomínky',
  published: '2026-10-13',
  related: ['splatnost-faktury', 'upominka-nezaplacena-faktura', 'elektronicka-faktura-isdoc'],
  blocks: [
    {
      t: 'p',
      text: 'Většina faktur dnes odchází e-mailem. Jak ho napíšeš, ovlivňuje, jestli se faktura dostane ke správnému člověku a jestli ji klient zaplatí včas. Stačí pár pravidel a vzor, který si upravíš.',
    },
    { t: 'h2', text: 'Je faktura poslaná e-mailem platná?' },
    {
      t: 'p',
      text: 'Ano. Faktura v PDF je elektronická faktura a je plnohodnotná, pokud s ní odběratel souhlasí. Souhlas nemusí být písemný, stačí, že ji přijme a zaplatí. Razítko ani podpis potřeba nejsou. Víc v článku [elektronická faktura](/blog/elektronicka-faktura-isdoc).',
    },
    { t: 'h2', text: 'Postup krok za krokem' },
    {
      t: 'ol',
      items: [
        'Ulož fakturu jako **PDF**, ne jako Word nebo Excel.',
        'Pojmenuj soubor srozumitelně, třeba „Faktura-20260001-Novakova.pdf“.',
        'Pošli ji na **fakturační e-mail** odběratele. Větší firmy mají zvláštní adresu pro faktury, zeptej se na ni předem.',
        'Do předmětu napiš číslo faktury, své jméno a splatnost.',
        'Do textu dej částku, splatnost, číslo účtu a variabilní symbol, ať klient nemusí otevírat přílohu.',
        'U nového klienta požádej o potvrzení, že fakturu dostal.',
      ],
    },
    { t: 'h2', text: 'Předmět e-mailu' },
    {
      t: 'template',
      title: 'Předmět zprávy',
      text: 'Faktura č. 20260001 – Jana Nováková – splatnost 27. 10. 2026',
    },
    { t: 'h2', text: 'Vzor e-mailu s fakturou' },
    {
      t: 'template',
      title: 'E-mail s fakturou',
      text: 'Dobrý den,\n\nv příloze posílám fakturu č. 20260001 za redesign webu na částku 24 000 Kč se splatností 27. 10. 2026.\n\nPlatební údaje:\nČíslo účtu: 123456789/0800\nVariabilní symbol: 20260001\n\nNa faktuře je i QR kód, stačí ho naskenovat v bankovní aplikaci.\n\nDěkuji za spolupráci a v případě dotazů jsem k dispozici.\n\nS pozdravem\nJana Nováková',
    },
    { t: 'h2', text: 'Vzor pro pravidelnou měsíční fakturu' },
    {
      t: 'template',
      title: 'Měsíční faktura',
      text: 'Dobrý den,\n\nposílám fakturu č. 20260014 za správu webu za říjen 2026. Částka 6 000 Kč, splatnost 14. 11. 2026, variabilní symbol 20260014.\n\nDěkuji a hezký den\nJana Nováková',
    },
    { t: 'h2', text: 'Vzor v angličtině' },
    {
      t: 'template',
      title: 'Invoice e-mail',
      text: 'Hello,\n\nplease find attached invoice no. 20260001 for the website redesign, amount EUR 1,000, due on 27 October 2026.\n\nBank details:\nIBAN: CZ65 0800 0000 1920 0014 5399\nBIC: GIBACZPX\nPayment reference: 20260001\n\nThank you for your business.\n\nBest regards,\nJana Nováková',
    },
    {
      t: 'p',
      text: 'Překlady dalších pojmů najdeš v článku [faktura v angličtině](/blog/faktura-anglicky).',
    },
    { t: 'h2', text: 'Aby e-mail nevypadal jako podvod' },
    {
      t: 'p',
      text: 'Podvodné e-maily s „fakturou“ jsou častý trik, a proto jsou účtárny opatrné. Pomůže, když:',
    },
    {
      t: 'ul',
      items: [
        'posíláš PDF, ne ZIP ani odkaz na neznámé úložiště',
        'v textu je konkrétní zakázka, částka a číslo faktury',
        'fakturu posíláš ze stejné adresy, ze které s klientem komunikuješ',
        'číslo účtu se nemění. Když se změní, dej klientovi vědět jinou cestou, třeba telefonem',
      ],
    },
    { t: 'h2', text: 'Kdy je faktura doručená' },
    {
      t: 'p',
      text: 'E-mailem je faktura doručená, jakmile dorazí do schránky adresáta. Na doručení záleží, protože od něj běží zákonná splatnost mezi firmami, viz [splatnost faktury](/blog/splatnost-faktury). Odeslaný e-mail si proto nemaž. Když klient nezaplatí, pomůže [upomínka](/blog/upominka-nezaplacena-faktura).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Je faktura poslaná e-mailem platná?', a: 'Ano. Faktura v PDF je plnohodnotná, pokud s ní odběratel souhlasí, a souhlas může být i tichý. Podpis ani razítko nejsou potřeba.' },
        { q: 'V jakém formátu poslat fakturu e-mailem?', a: 'V PDF. Nedá se omylem upravit a otevře se na každém zařízení. Firmy, které to chtějí, můžou dostat i strukturovanou fakturu ISDOC.' },
        { q: 'Co napsat do předmětu e-mailu s fakturou?', a: 'Číslo faktury, své jméno nebo firmu a splatnost, například „Faktura č. 20260001 – Jana Nováková – splatnost 27. 10. 2026“.' },
        { q: 'Co napsat do e-mailu s fakturou?', a: 'Za co fakturu posíláš, částku, splatnost, číslo účtu a variabilní symbol. Vzor najdeš výše v článku.' },
        { q: 'Musím fakturu poslat i poštou?', a: 'Ne, pokud odběratel elektronickou fakturu přijímá. Poštou nebo do datové schránky ji posílej jen tomu, kdo o to stojí.' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktura e-mailem na jedno kliknutí',
      text: 'Fakturo pošle klientovi fakturu e-mailem jako PDF i s odkazem, přes který si ji otevře v prohlížeči. Na faktuře je QR platba, takže zaplatí na dvě kliknutí. [Začni zdarma](/sign-up).',
    },
  ],
}
