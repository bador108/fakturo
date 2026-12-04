import type { Post } from '../types'
import { LATE_PAYMENT_RULES, LATE_PAYMENT_INTEREST, LATE_PAYMENT_DECREE } from '../sources'

export const upominkaNezaplacenaFaktura: Post = {
  slug: 'upominka-nezaplacena-faktura',
  title: 'Upomínka nezaplacené faktury: 3 vzory ke zkopírování',
  // Návrh title/description, varianta A (BRIEF-SEO-DEV.md bod 2.1). Varianta B je v náhledu pro majitele.
  seoTitle: 'Vzor upomínky nezaplacené faktury ke zkopírování',
  description:
    'Zkopíruj vzor první i druhé upomínky a předžalobní výzvy. Doplň číslo faktury, částku, splatnost a účet. Zdarma, bez registrace.',
  answer:
    'Upomínka má klientovi připomenout číslo dokladu, částku a termín úhrady. První upomínku je vhodné poslat tři až sedm dní po splatnosti, předtím zkontroluj účet, zda platba nepřišla pod jiným variabilním symbolem. Článek obsahuje vzory první i druhé upomínky a podklad předžalobní výzvy ke zkopírování.',
  category: 'Platby a upomínky',
  published: '2026-09-21',
  updated: '2026-11-30',
  related: ['vymahani-nezaplacene-faktury', 'splatnost-faktury', 'qr-platba-na-fakture', 'parovani-plateb-z-bankovniho-vypisu'],
  sources: [LATE_PAYMENT_RULES, LATE_PAYMENT_INTEREST, LATE_PAYMENT_DECREE],
  blocks: [
    {
      t: 'p',
      text: 'Tenhle článek obsahuje vzory upomínek od první po předžalobní výzvu; když klient neplatí ani po nich, pokračuj článkem [vymáhání nezaplacené faktury krok za krokem](/blog/vymahani-nezaplacene-faktury). Upomínka nezaplacené faktury má klientovi připomenout číslo dokladu, částku a termín úhrady. Začni stručně a věcně. Rovnou přejdi na [vzor první upomínky](#vzor-prvni-upominky), [druhou upomínku](#vzor-druhe-upominky) nebo [podklad předžalobní výzvy](#vzor-predzalobni-vyzvy). Texty si zkopíruj zdarma a uprav podle skutečné pohledávky.',
    },
    { t: 'h2', text: 'Kdy poslat první upomínku' },
    {
      t: 'p',
      text: 'Několik dní po splatnosti, ideálně po třech až sedmi. Dřív působíš netrpělivě, později se ti špatně vysvětluje, proč jsi nereagoval hned. Před odesláním ještě zkontroluj účet, jestli platba nepřišla pod jiným variabilním symbolem.',
    },
    // Skutečný snímek z appky Fakturo, smyšlené údaje. Návrh popisku – nutná lidská kontrola.
    {
      t: 'figure',
      src: '/screenshots/upominky/faktury-po-splatnosti.webp',
      width: 1600,
      height: 561,
      alt: 'Seznam faktur ve Fakturu s filtrem Po splatnosti: dvě faktury, Pekárna Zlatý klas 7 600 Kč se splatností 19. 11. 2026 a Fitness Rovnováha 9 800 Kč se splatností 13. 11. 2026, dohromady 17 400 Kč',
      caption: 'Filtr Po splatnosti v seznamu faktur. Než upomínku pošleš, ověř v bance, že platba opravdu nepřišla.',
    },
    { t: 'h2', text: 'Co má upomínka obsahovat' },
    {
      t: 'ul',
      items: [
        'Číslo faktury a dlužnou částku',
        'Původní datum splatnosti',
        'Nový termín, například sedm dní od odeslání',
        'Číslo účtu a variabilní symbol',
        'Kopii faktury v příloze',
        'Tvůj kontakt pro případ, že je s fakturou nějaký problém',
      ],
    },
    { t: 'h2', text: 'Vzor první upomínky' },
    { t: 'p', text: 'Slušná připomínka, kterou pošleš pár dní po splatnosti. Nikoho neobviňuje a nechává prostor pro to, že platba je už na cestě.' },
    {
      t: 'template',
      title: 'První upomínka',
      text: 'Dobrý den,\n\ndovolujeme si vás upozornit, že faktura č. 2026/042 na částku 15 730 Kč byla splatná 14. 9. 2026 a její úhradu zatím neevidujeme. Prosíme o zaplacení do 7 dnů na účet 123456789/0800, variabilní symbol 2026042.\n\nPokud jste již zaplatili, považujte prosím tuto zprávu za bezpředmětnou. Fakturu pro jistotu přikládáme znovu.\n\nDěkujeme a přejeme hezký den\nJana Nováková',
    },
    { t: 'h2', text: 'Vzor druhé upomínky' },
    { t: 'p', text: 'Když na první upomínku nikdo nereaguje, druhá má pevný termín a připomene úrok z prodlení. Pořád ale nechává možnost, že se něco pokazilo.' },
    {
      t: 'template',
      title: 'Druhá upomínka',
      text: 'Dobrý den,\n\nani po naší upomínce ze dne 21. 9. 2026 jsme neobdrželi úhradu faktury č. 2026/042 na částku 15 730 Kč, splatné 14. 9. 2026. Prosíme o její zaplacení nejpozději do 5. 10. 2026 na účet 123456789/0800, variabilní symbol 2026042.\n\nUpozorňujeme, že od data splatnosti nám vzniká nárok na zákonný úrok z prodlení. Pokud je s fakturou nějaký problém, ozvěte se nám prosím.\n\nS pozdravem\nJana Nováková',
    },
    { t: 'h2', text: 'Vzor předžalobní výzvy' },
    {
      t: 'p',
      text: 'Poslední krok před soudem. Podle § 142a občanského soudního řádu ji musíš dlužníkovi poslat **nejméně 7 dní před podáním žaloby**, jinak ti soud nemusí přiznat náhradu nákladů řízení. Pošli ji doporučeně nebo do datové schránky, ať máš doklad o doručení.',
    },
    {
      t: 'template',
      title: 'Předžalobní výzva',
      text: 'Předžalobní výzva k zaplacení\n\nVážená paní, vážený pane,\n\nvyzýváme vás k úhradě dlužné částky 15 730 Kč z faktury č. 2026/042, splatné 14. 9. 2026, spolu se zákonným úrokem z prodlení. Částku uhraďte nejpozději do 7 dnů od doručení této výzvy na účet 123456789/0800, variabilní symbol 2026042.\n\nPokud pohledávku v této lhůtě neuhradíte, podáme návrh na vydání platebního rozkazu u příslušného soudu. V řízení můžeme uplatnit také náhradu nákladů; o jejím přiznání rozhodne soud.\n\nVýzvu zasíláme podle § 142a zákona č. 99/1963 Sb., občanský soudní řád.\n\nV Praze dne 6. 10. 2026\nJana Nováková, IČO 12345678',
    },
    { t: 'h2', text: 'Úrok z prodlení' },
    {
      t: 'p',
      text: 'Od prvního dne po splatnosti ti vzniká nárok na úrok z prodlení. Jeho výše je **repo sazba České národní banky platná k prvnímu dni pololetí, ve kterém prodlení začalo, plus osm procentních bodů ročně**. Konkrétní repo sazbu ověř u ČNB pro první den příslušného pololetí. Nepoužívej automaticky aktuální sazbu nebo číslo ze staršího vzoru. Obecný postup popisuje článek [splatnost faktury](/blog/splatnost-faktury). Mezi podnikateli můžeš navíc požadovat paušální náhradu nákladů spojených s vymáháním, nejméně 1 200 Kč za každou pohledávku. Jestli to uplatníš, je na tobě, mnoho lidí to u dobrých klientů nedělá.',
    },
        { t: 'tool', id: 'late-payment' },
    { t: 'h2', text: 'Když klient dál nereaguje' },
    {
      t: 'p',
      text: 'Když nezabere ani druhá upomínka, pošli předžalobní výzvu a zvaž návrh na elektronický platební rozkaz. Promlčení, úrok, soudní poplatky i opravu DPH u nedobytné pohledávky rozebírá článek [vymáhání nezaplacené faktury](/blog/vymahani-nezaplacene-faktury).',
    },
    { t: 'h2', text: 'Jak si upomínky ulehčit' },
    {
      t: 'p',
      text: 'Pro další zakázku vytvoř [fakturu s QR platbou v generátoru zdarma](/faktura-online-zdarma). S vyplněným IBANem klient dostane platební údaje i v QR kódu a nemusí je přepisovat. Samotný generátor upomínky neposílá; automatické připomínání nabízí přihlášený účet v [plánu Pro](/cenik).',
    },
    // Skutečný snímek z appky Fakturo, smyšlené údaje. Návrh popisku – nutná lidská kontrola.
    {
      t: 'figure',
      src: '/screenshots/upominky/upominky-u-faktury.webp',
      width: 1400,
      height: 1232,
      alt: 'Automatické upomínky u faktury 2026040 se splatností 19. 11.: připomínka před splatností 16. 11. odeslána, 1. upomínka 22. 11. a 2. upomínka 26. 11. odeslány, 3. upomínka 3. 12. naplánována',
      caption: 'Časová osa upomínek u jedné faktury v plánu Pro. Po zaplacení se další upomínky už neposílají.',
    },
    {
      t: 'figure',
      src: '/screenshots/cenik/pro-automaticke-upominky.webp',
      width: 1600,
      height: 1263,
      alt: 'Nastavení automatických upomínek: výběr tónu Přátelský, Věcný nebo Formální, náhled textu první upomínky a zaškrtnuté termíny 3 dny před splatností a 3, 7 a 14 dní po splatnosti',
      caption: 'Nastavení upomínek s náhledem textu. Výchozí termíny jsou 3 dny před splatností a 3, 7 a 14 dní po ní.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Kdy poslat první upomínku?', a: 'První upomínku je vhodné poslat tři až sedm dní po splatnosti. Než ji odešleš, zkontroluj účet, jestli platba nepřišla pod jiným variabilním symbolem nebo se zpožděním banky. Zákon přesný den první upomínky nepředepisuje; jde o praktický postup. Druhou upomínku pošli s pevným termínem, pokud první nezabrala.' },
        { q: 'Jak napsat upomínku?', a: 'Do upomínky uveď číslo faktury, částku, původní splatnost a způsob úhrady, ideálně i číslo účtu a variabilní symbol. Zákon formu nepředepisuje, stačí e-mail; pro případný spor je písemný záznam lepší než telefon. První upomínku je vhodné poslat tři až sedm dní po splatnosti, předtím zkontroluj účet. Vzory první i druhé upomínky ke zkopírování jsou v tomto článku.' },
        { q: 'Musí být upomínka písemná?', a: 'Zákon formu upomínky nepředepisuje, stačí e-mail. Pro případný spor se hodí mít písemný záznam, proto je e-mail nebo dopis lepší než telefon. Do upomínky uveď číslo faktury, částku, původní splatnost a způsob úhrady. Vzory první i druhé upomínky ke zkopírování jsou v tomto článku.' },
        { q: 'Kolik upomínek poslat?', a: 'Obvykle stačí dvě upomínky: první slušná připomínka a druhá s pevným termínem a upozorněním na úrok z prodlení. Zákon počet upomínek neukládá. Když nezabere ani druhá, přichází na řadu předžalobní výzva podle § 142a občanského soudního řádu, kterou je třeba odeslat nejméně 7 dní před podáním žaloby.' },
        { q: 'Můžu po klientovi chtít úrok z prodlení?', a: 'Ano, od prvního dne po splatnosti můžeš chtít zákonný úrok z prodlení, i když ho nemáš ve smlouvě. Výše je dvoutýdenní repo sazba ČNB platná k prvnímu dni pololetí, v němž prodlení začalo, plus osm procentních bodů ročně, podle nařízení vlády č. 351/2013 Sb. Mezi podnikateli lze požadovat i paušální náhradu nákladů na vymáhání, nejméně 1 200 Kč.' },
        { q: 'Co je předžalobní výzva?', a: 'Předžalobní výzva je poslední výzva k zaplacení před podáním žaloby. Podle § 142a občanského soudního řádu ji musíš odeslat nejméně 7 dní před podáním žaloby, jinak ti soud nemusí přiznat náhradu nákladů řízení. Hodí se ji poslat doporučeně nebo do datové schránky a uvést částku, číslo faktury a lhůtu k úhradě. Vzor je v tomto článku.' },
      ],
    },
    {
      t: 'tip',
      title: 'Upomínky za tebe',
      text: 'V plánu Pro Fakturo posílá upomínky samo, ve výchozím nastavení tři, sedm a čtrnáct dní po splatnosti. Platby z bankovního výpisu se navíc [párují s fakturami](/blog/parovani-plateb-z-bankovniho-vypisu), takže zaplacené faktury upomínku nedostanou.',
    },
  ],
}
