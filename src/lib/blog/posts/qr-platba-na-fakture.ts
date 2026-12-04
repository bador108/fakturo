import type { Post } from '../types'
import { QR_PLATBA_STANDARD } from '../sources'

export const qrPlatba: Post = {
  slug: 'qr-platba-na-fakture',
  title: 'QR platba na faktuře',
  seoTitle: 'QR platba na faktuře: jak funguje, jak ji vytvořit – Fakturo',
  description:
    'Jak funguje QR platba, co v kódu je, proč se vyplatí dát ji na každou fakturu a na co si dát pozor, aby platba dorazila správně.',
  answer:
    'QR platba na faktuře obsahuje číslo účtu, částku, měnu, variabilní symbol a případně zprávu pro příjemce. Formát vydala Česká bankovní asociace a umí ho načíst aplikace českých bank, takže klient nic nepřepisuje. Tím se snižuje riziko překlepu v platebních údajích.',
  category: 'Platby a upomínky',
  published: '2026-09-21',
  updated: '2026-11-03',
  related: ['upominka-nezaplacena-faktura', 'cislovani-faktur', 'splatnost-faktury'],
  sources: [QR_PLATBA_STANDARD],
  blocks: [
    {
      t: 'p',
      text: 'Tenhle článek vysvětluje obecně, jak QR platba funguje; co přesně umí Fakturo, popisuje stránka [QR platba na faktuře ve Fakturu](/qr-platba-na-fakture), a samostatný kód bez faktury sestavíš v [generátoru QR platby](/generator-qr-platby). QR kód na faktuře zná každý, kdo někdy platil přes mobilní bankovnictví. Naskenuješ ho, banka předvyplní příkaz a ty jen potvrdíš. Pro toho, kdo fakturuje, je to jeden z nejlevnějších způsobů, jak dostat zaplaceno rychleji.',
    },
    { t: 'h2', text: 'Jak QR platba funguje' },
    {
      t: 'p',
      text: 'V kódu je zapsané číslo účtu, částka, měna, variabilní symbol a případně zpráva pro příjemce. Formát vydala Česká bankovní asociace a umí ho načíst aplikace všech českých bank. Klient nic nepřepisuje, takže nemůže udělat překlep.',
    },
    { t: 'h2', text: 'Proč ji dát na každou fakturu' },
    {
      t: 'ul',
      items: [
        '**Rychlejší platba**, protože stačí otevřít bankovnictví a naskenovat kód',
        '**Méně překlepů** v čísle účtu i v částce',
        '**Správný variabilní symbol**, díky kterému platbu snadno spáruješ s fakturou',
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
      text: 'Bez něj se platba u tebe objeví jen jako částka od neznámého odesílatele. Když má každá faktura svůj symbol, poznáš z výpisu hned, kdo zaplatil co. Nejjednodušší je použít jako symbol číslo faktury, víc v článku [variabilní symbol](/blog/variabilni-symbol). Souvisí to i s upomínkami. Pokud platby správně přiřadíš, nemusíš zbytečně upomínat ty, kdo už zaplatili, jak popisuje článek [vzor upomínky nezaplacené faktury](/blog/upominka-nezaplacena-faktura).',
    },
    {
      t: 'tip',
      title: 'QR platba ve Fakturu',
      text: 'Když máš ve Fakturu vyplněný bankovní účet, doklad obsahuje QR platbu s částkou a variabilním symbolem. Žádný kód nekreslíš ručně, stačí [vystavit fakturu](/faktura-online-zdarma). Co přesně Fakturo do kódu zapisuje, je na stránce [QR platba na faktuře ve Fakturu](/qr-platba-na-fakture). Samostatný kód bez dokladu sestavíš v [generátoru QR platby](/generator-qr-platby).',
    },
  ],
}
