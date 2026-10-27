import type { Post } from '../types'

export const qrPlatba: Post = {
  slug: 'qr-platba-na-fakture',
  title: 'QR platba na faktuře',
  seoTitle: 'QR platba na faktuře: jak funguje a jak ji vytvořit zdarma – Fakturo',
  description:
    'Jak funguje QR platba, co v kódu je, proč se vyplatí dát ji na každou fakturu a na co si dát pozor, aby platba dorazila správně.',
  category: 'Platby a upomínky',
  published: '2026-09-21',
  updated: '2026-10-27',
  related: ['upominka-nezaplacena-faktura', 'cislovani-faktur', 'splatnost-faktury'],
  sources: [
    {
      title: 'QR Platba: specifikace formátu',
      url: 'https://qr-platba.cz/pro-vyvojare/specifikace-formatu/',
      detail: 'Popis českého formátu Short Payment Descriptor (SPAYD) a polí pro účet, částku, měnu a platební symboly.',
    },
  ],
  blocks: [
    {
      t: 'p',
      text: 'QR platba na faktuře pomáhá klientovi předvyplnit platební příkaz v bankovní aplikaci. Po načtení zkontroluje účet, částku a měnu a platbu sám potvrdí. Ve [Fakturu vytvoříš fakturu s QR platbou zdarma](/generator), když doplníš IBAN a použiješ podporovaný formát platby.',
    },
    { t: 'h2', text: 'Jak QR platba funguje' },
    {
      t: 'p',
      text: 'Český formát QR Platba (SPAYD) zapisuje účet ve tvaru IBAN, částku, měnu a případně variabilní symbol nebo zprávu pro příjemce. Bankovní aplikace, která tento formát podporuje, údaje načte do příkazu. Odpadá ruční přepisování, ale chyba v původních údajích se přenese i do QR kódu. Podporu konkrétní měny a formátu si ověř u své banky.',
    },
    { t: 'h2', text: 'Ukázka QR platby na faktuře' },
    {
      t: 'figure',
      src: '/blog/vzory/faktura-neplatce-dph.webp',
      width: 1400,
      height: 1458,
      alt: 'Vzor faktury Fakturo s částkou 24 850 Kč, variabilním symbolem 2026042 a QR platbou vedle platebních údajů.',
      caption: 'Ukázkový doklad, nikoli výzva k úhradě. Údaje jsou vzorové; tuto fakturu neplať.',
      pdf: '/blog/vzory/vzor-faktura-neplatce-dph.pdf',
    },
    {
      t: 'p',
      text: 'Na ukázce jsou vedle QR kódu vytištěné i běžné platební údaje. Před potvrzením v bance porovnej částku **24 850 Kč**, měnu **CZK** a variabilní symbol **2026042** s dokladem. Účet ověř podle údajů dodavatele. Další [vzory faktur v PDF, Wordu a Excelu](/blog/vzor-faktury) najdeš v samostatném přehledu.',
    },
    { t: 'h2', text: 'Jak přidat QR platbu ve Fakturu' },
    {
      t: 'ol',
      items: [
        'Otevři [generátor bez registrace](/generator), nebo novou fakturu ve svém účtu, a vyplň dodavatele, klienta a položky.',
        'Doplň správný IBAN dodavatele. U českého dodavatele Fakturo vytváří QR Platbu pro faktury v CZK nebo EUR; načtení konkrétní měny záleží také na bance příjemce dokladu.',
        'Vyplň variabilní symbol a zkontroluj částku k úhradě. QR kód převezme tyto údaje z faktury.',
        'Stáhni PDF a ověř platební údaje i QR kód. Při zkoušce načtení platbu nepotvrzuj. Hotový doklad pak pošli klientovi.',
      ],
    },
    { t: 'h2', text: 'Proč ji dát na každou fakturu' },
    {
      t: 'ul',
      items: [
        '**Rychlejší platba**, protože stačí otevřít bankovnictví a naskenovat kód',
        '**Méně překlepů** v čísle účtu i v částce',
        '**Přenesený variabilní symbol** z faktury, který pomůže při párování platby',
        '**Méně dotazů**, protože klient hned vidí, kam a kolik poslat',
      ],
    },
    { t: 'h2', text: 'Na co si dát pozor' },
    {
      t: 'ul',
      items: [
        'Číslo účtu musí být správné, v kódu se zapisuje ve tvaru IBAN',
        'Částka v kódu musí odpovídat částce k úhradě na faktuře',
        'Variabilní symbol by měl být jedinečný pro každou fakturu, obvykle číslo faktury',
        'Měna kódu se musí shodovat s měnou faktury',
      ],
    },
    { t: 'h2', text: 'Proč záleží na variabilním symbolu' },
    {
      t: 'p',
      text: 'Variabilní symbol pomáhá přiřadit platbu ke správné faktuře. Bez něj můžeš potřebovat dohledat částku, účet nebo zprávu od klienta. Pro český variabilní symbol použij nejvýše 10 číslic; číslo faktury s pomlčkami nebo lomítky nepřebírej beze změny. Více vysvětluje článek [variabilní symbol](/blog/variabilni-symbol). Správné přiřazení úhrad také pomůže neposílat [upomínku](/blog/upominka-nezaplacena-faktura) tomu, kdo už zaplatil.',
    },
    {
      t: 'tip',
      title: 'QR platba ve Fakturu',
      text: 'Samotné číslo účtu v textu nestačí: doplň pole IBAN. Český dodavatel má ve Fakturu QR Platbu pro CZK a EUR; u podporovaných evropských zemí se pro EUR používá formát SEPA QR. U ostatních kombinací se QR kód nemusí vytvořit. Klient může vždy použít také vytištěné platební údaje.',
    },
    { t: 'faq', items: [
      { q: 'Znamená načtení QR kódu, že je faktura zaplacená?', a: 'Ne. Načtení pouze předvyplní příkaz. Klient ho musí zkontrolovat a potvrdit v bance. Úhradu ověř podle přijaté platby, ve Fakturu například [párováním z bankovního výpisu](/blog/parovani-plateb-z-bankovniho-vypisu).' },
      { q: 'Proč bankovní aplikace QR platbu nenačte?', a: 'Zkontroluj čitelnost kódu, správnost IBANu a podporu měny i formátu v dané aplikaci. Česká QR Platba a SEPA QR jsou rozdílné formáty. Pokud načtení nefunguje, použij platební údaje vytištěné na dokladu.' },
      { q: 'Můžu vytvořit fakturu s QR platbou bez registrace?', a: 'Ano. [Generátor Fakturo](/generator) vytvoří PDF zdarma. Doplň správný IBAN a použij podporovanou kombinaci země dodavatele a měny. Pro uložené klienty a historii faktur si můžeš založit účet.' },
    ] },
  ],
}
