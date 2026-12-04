import type { Post } from '../types'

export const variabilniSymbol: Post = {
  slug: 'variabilni-symbol',
  title: 'Variabilní symbol a co napsat na fakturu',
  seoTitle: 'Variabilní symbol: co to je a co napsat na fakturu – Fakturo',
  description:
    'Co je variabilní symbol, kolik může mít číslic, proč se na faktuře obvykle shoduje s číslem faktury a co dělat u platby ze zahraničí. Plus konstantní a specifický symbol.',
  answer:
    'Variabilní symbol je číslo o nejvýš 10 číslicích, podle kterého příjemce pozná, za co mu kdo zaplatil. Na faktuře se obvykle shoduje s číslem faktury a smí obsahovat jen číslice, bez mezer a bez nul na začátku. Zahraniční a SEPA platby ho neznají, číslo faktury se píše do zprávy pro příjemce.',
  category: 'Platby a upomínky',
  published: '2026-10-13',
  related: ['cislovani-faktur', 'qr-platba-na-fakture', 'upominka-nezaplacena-faktura'],
  blocks: [
    {
      t: 'p',
      text: '**Variabilní symbol** je číslo, podle kterého příjemce pozná, za co mu kdo zaplatil. Má nejvýš 10 číslic a je specialitou českého a slovenského platebního styku. Na faktuře je to jeden z nejdůležitějších údajů, protože bez něj se platba těžko páruje s fakturou.',
    },
    { t: 'h2', text: 'K čemu variabilní symbol slouží' },
    {
      t: 'ul',
      items: [
        'Ve výpisu z účtu hned vidíš, kterou fakturu klient zaplatil',
        'Na výpisu podle něj poznáš, kterou fakturu klient zaplatil',
        'Klient nemusí do zprávy psát, za co platí',
        'Méně zbytečných [upomínek](/blog/upominka-nezaplacena-faktura) těm, kdo už zaplatili',
      ],
    },
    { t: 'h2', text: 'Co napsat jako variabilní symbol' },
    {
      t: 'p',
      text: 'Nejjednodušší je použít **číslo faktury**. Proto se vyplatí číslovat faktury jen číslicemi, třeba 20260001. Pokud máš v čísle písmena, lomítko nebo pomlčku, použij jako variabilní symbol jen jeho číselnou část a drž se toho u všech faktur. Víc v článku [číslování faktur](/blog/cislovani-faktur).',
    },
    { t: 'h2', text: 'Pravidla pro variabilní symbol' },
    {
      t: 'ul',
      items: [
        '**Jen číslice**, žádná písmena, mezery ani lomítka',
        '**Nejvýš 10 číslic**',
        '**Bez nul na začátku** – banky je často ignorují, takže 0042 a 42 se pak nedají rozlišit',
        '**Jedna faktura, jeden symbol** – se stejným symbolem na dvou fakturách nepoznáš, kterou z nich klient zaplatil',
      ],
    },
    { t: 'h2', text: 'Konstantní a specifický symbol' },
    {
      t: 'p',
      text: '**Konstantní symbol** se dřív vyplňoval kvůli statistice plateb, dnes ho u běžných plateb vyplňovat nemusíš. **Specifický symbol** je doplňkový identifikátor, také nejvýš 10 číslic. Používají ho hlavně úřady, pojišťovny nebo školy, když potřebují rozlišit plátce. Na běžnou fakturu ho dávat nemusíš.',
    },
    { t: 'h2', text: 'Platba ze zahraničí' },
    {
      t: 'p',
      text: 'Zahraniční a SEPA platby variabilní symbol neznají. Požádej klienta, aby číslo faktury napsal do zprávy pro příjemce (anglicky „payment reference“). Na fakturu do zahraničí proto napiš i větu typu „Please use invoice number 20260001 as payment reference“. Víc v článku [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    { t: 'h2', text: 'Když klient zadá špatný symbol' },
    {
      t: 'p',
      text: 'Platba přijde, jen z ní hned nepoznáš, ke které faktuře patří. Dohledej ji podle částky, jména odesílatele a data a přiřaď ji ručně. Pokud si nejsi jistý, za co klient platil, zeptej se ho dřív, než pošleš upomínku.',
    },
    { t: 'h2', text: 'Variabilní symbol v QR platbě' },
    {
      t: 'p',
      text: 'QR kód na faktuře obsahuje číslo účtu, částku i variabilní symbol. Klient ho jen naskenuje v bankovní aplikaci a nic nepřepisuje, takže se nemůže splést. Jak to funguje, popisuje článek [QR platba na faktuře](/blog/qr-platba-na-fakture).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Co je variabilní symbol?', a: 'Číslo o nejvýš 10 číslicích, podle kterého příjemce pozná, za co mu kdo zaplatil. Na faktuře se obvykle shoduje s číslem faktury.' },
        { q: 'Kolik číslic má variabilní symbol?', a: 'Nejvýš 10. Smí obsahovat jen číslice.' },
        { q: 'Musí být variabilní symbol stejný jako číslo faktury?', a: 'Nemusí, ale je to nejjednodušší a nejpřehlednější. Hlavně musí být pro každou fakturu jiný.' },
        { q: 'Je konstantní symbol povinný?', a: 'U běžných plateb ne. Dřív se vyplňoval kvůli statistice plateb, dnes ho banky nevyžadují.' },
        { q: 'Co když klient zaplatí bez variabilního symbolu?', a: 'Platba je zaplacená, jen ji musíš spárovat ručně podle částky, odesílatele a data.' },
        { q: 'Jak zadat variabilní symbol u platby ze zahraničí?', a: 'Zahraniční platby ho nemají. Klient napíše číslo faktury do zprávy pro příjemce, tedy do pole payment reference.' },
      ],
    },
    {
      t: 'tip',
      title: 'Variabilní symbol se doplní sám',
      text: 'Fakturo použije číslo faktury jako variabilní symbol a přidá ho do QR platby, takže ho klient nepřepisuje. Platby z nahraného výpisu pak navrhne ke spárování podle částky a měny; úhradu potvrdíš ty. Fakturu s variabilním symbolem stáhneš bez účtu v [generátoru faktur zdarma](/faktura-online-zdarma), s vyplněným IBAN i s QR platbou. Nebo si [založ účet](/sign-up).',
    },
  ],
}
