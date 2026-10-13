import type { Post } from '../types'

export const splatnostFaktury: Post = {
  slug: 'splatnost-faktury',
  title: 'Splatnost faktury: zákonná lhůta a úrok z prodlení',
  seoTitle: 'Splatnost faktury: zákonná lhůta 30 dní a úrok z prodlení 2026 – Fakturo',
  description:
    'Jakou splatnost dát na fakturu, jaká je zákonná splatnost mezi firmami, kdy smí být delší než 60 dní a kolik je úrok z prodlení v roce 2026. S příkladem výpočtu.',
  category: 'Platby a upomínky',
  published: '2026-10-13',
  related: ['upominka-nezaplacena-faktura', 'qr-platba-na-fakture', 'jak-vystavit-fakturu'],
  blocks: [
    {
      t: 'p',
      text: 'Splatnost je den, do kterého má klient fakturu zaplatit. Většinou si ji domluvíte ve smlouvě nebo v objednávce a faktura ji jen zopakuje. Zákon ale říká, co platí, když se nedomluvíte, a hlídá i to, aby si velký odběratel nediktoval splatnost několik měsíců.',
    },
    { t: 'h2', text: 'Jakou splatnost dát na fakturu' },
    {
      t: 'ul',
      items: [
        '**14 dní** – nejběžnější volba u freelancerů a malých zakázek',
        '**30 dní** – obvyklé u větších firem, které platí v pravidelných platebních bězích',
        '**7 dní a méně** – u soukromých osob, drobných zakázek nebo zálohových faktur',
      ],
    },
    {
      t: 'p',
      text: 'Kratší splatnost si mezi podnikateli můžeš sjednat bez omezení. Čím dřív po dodání fakturu pošleš, tím dřív začne splatnost běžet.',
    },
    { t: 'h2', text: 'Zákonná splatnost mezi podnikateli' },
    {
      t: 'p',
      text: 'Když se s firmou na splatnosti nedomluvíš, je cena podle občanského zákoníku splatná **do 30 dnů** od doručení faktury, nebo od dodání zboží či služby, pokud přišlo později. Když jste si dohodli převzetí nebo kontrolu díla, běží 30 dní od převzetí.',
    },
    { t: 'h2', text: 'Splatnost delší než 60 dní' },
    {
      t: 'p',
      text: 'Mezi podnikateli smí být splatnost delší než **60 dní** jen tehdy, když jste si ji výslovně ujednali a není vůči tobě jako věřiteli hrubě nespravedlivá. Pokud ti ji odběratel vnutil, můžeš se dovolat toho, že takové ujednání neplatí, a pak se použije zákonných 30 dní. U zakázek pro stát, obce a jiné veřejné instituce jsou pravidla ještě přísnější.',
    },
    { t: 'h2', text: 'Splatnost u soukromé osoby' },
    {
      t: 'p',
      text: 'U spotřebitelů pravidlo 30 dní neplatí. Když splatnost nesjednáte, můžeš zaplacení požadovat hned a zákazník má zaplatit bez zbytečného odkladu. Proto na fakturu pro soukromou osobu vždy napiš konkrétní datum splatnosti.',
    },
    { t: 'h2', text: 'Kdy je faktura zaplacená včas' },
    {
      t: 'ul',
      items: [
        'Bezhotovostní platba je zaplacená **připsáním na tvůj účet**, ne odesláním z účtu klienta',
        'Když splatnost připadne na sobotu, neděli nebo svátek, posouvá se na nejbližší pracovní den',
        'Platba pod špatným variabilním symbolem je zaplacená, jen ji musíš dohledat. Pomůže [QR platba](/blog/qr-platba-na-fakture), se kterou klient nic nepřepisuje',
      ],
    },
    { t: 'h2', text: 'Úrok z prodlení v roce 2026' },
    {
      t: 'p',
      text: 'Od prvního dne po splatnosti ti vzniká nárok na zákonný úrok z prodlení. Ročně je to **repo sazba ČNB platná k prvnímu dni pololetí, ve kterém prodlení začalo, plus 8 procentních bodů**. Sazba se pak po celou dobu prodlení nemění.',
    },
    {
      t: 'ul',
      items: [
        'Prodlení začalo v **1. pololetí 2026**: repo sazba 3,50 %, úrok z prodlení **11,50 % ročně**',
        'Prodlení začalo ve **2. pololetí 2026**: repo sazba 3,75 %, úrok z prodlení **11,75 % ročně**',
      ],
    },
    {
      t: 'p',
      text: 'Výpočet: dlužná částka × roční sazba × počet dní prodlení / 365. Faktura na **50 000 Kč** splatná 15. září 2026, kterou klient zaplatí o 30 dní později, nese úrok 50 000 × 11,75 % × 30 / 365 = **482,88 Kč**. Mezi podnikateli můžeš navíc chtít paušální náhradu nákladů spojených s vymáháním, **1 200 Kč** za každou pohledávku.',
    },
    { t: 'h2', text: 'Jak dostat zaplaceno včas' },
    {
      t: 'ol',
      items: [
        'Domluv splatnost předem a napiš ji do nabídky i objednávky.',
        'Fakturu pošli hned po dodání, ne na konci měsíce.',
        'Přidej na fakturu QR kód, ať klient platí na dvě kliknutí.',
        'U větších zakázek chtěj zálohu, viz [zálohová faktura](/blog/zalohova-faktura-nebo-danovy-doklad).',
        'Pár dní po splatnosti pošli slušnou [upomínku](/blog/upominka-nezaplacena-faktura).',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Jaká je zákonná splatnost faktury?', a: 'Mezi podnikateli 30 dní od doručení faktury nebo od dodání, pokud jste si nedomluvili jinou. U soukromé osoby bez sjednané splatnosti můžeš zaplacení chtít hned.' },
        { q: 'Může být splatnost faktury 90 dní?', a: 'Mezi podnikateli jen tehdy, když je výslovně sjednaná a není vůči dodavateli hrubě nespravedlivá. Jinak se můžeš dovolat její neplatnosti a platí zákonných 30 dní.' },
        { q: 'Od kdy se počítá splatnost faktury?', a: 'Od data, které je na faktuře, obvykle od data vystavení. Zákonná třicetidenní lhůta mezi podnikateli běží od doručení faktury nebo od dodání, podle toho, co nastalo později.' },
        { q: 'Kolik je úrok z prodlení v roce 2026?', a: '11,50 % ročně, pokud prodlení začalo v prvním pololetí 2026, a 11,75 % ročně, pokud začalo ve druhém pololetí. Je to repo sazba ČNB k prvnímu dni pololetí plus 8 procentních bodů.' },
        { q: 'Je faktura zaplacená včas, když ji klient odeslal v den splatnosti?', a: 'Ne. Peněžitý dluh je splněný připsáním peněz na účet věřitele. Když peníze dorazí den po splatnosti, je klient v prodlení.' },
        { q: 'Co když splatnost připadne na víkend?', a: 'Posouvá se na nejbližší následující pracovní den.' },
      ],
    },
    {
      t: 'tip',
      title: 'Splatnost hlídá Fakturo',
      text: 'Splatnost nastavíš jedním kliknutím na 7, 14 nebo 30 dní. Fakturo pak hlídá, které faktury jsou po splatnosti, páruje platby z výpisu banky a v plánu Pro samo posílá upomínky. [Začni zdarma](/sign-up).',
    },
  ],
}
