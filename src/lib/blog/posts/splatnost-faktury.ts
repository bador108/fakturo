import type { Post } from '../types'
import { LATE_PAYMENT_RULES, LATE_PAYMENT_INTEREST, REPO_RATE_HISTORY, LATE_PAYMENT_DECREE } from '../sources'

export const splatnostFaktury: Post = {
  slug: 'splatnost-faktury',
  title: 'Splatnost faktury a úrok z prodlení',
  seoTitle: 'Splatnost faktury: lhůta 30 dní a úrok z prodlení – Fakturo',
  description:
    'Jakou splatnost dát na fakturu, jaká je zákonná splatnost mezi firmami, kdy smí být delší než 60 dní a kolik je úrok z prodlení v roce 2026. S příkladem výpočtu.',
  answer:
    'Splatnost je den, do kterého má klient fakturu zaplatit, obvykle podle smlouvy nebo objednávky. Mezi podnikateli je zákonná splatnost 30 dní od doručení faktury nebo od dodání, pokud jste si nedomluvili jinou. U soukromé osoby bez sjednané splatnosti můžeš zaplacení chtít hned.',
  category: 'Platby a upomínky',
  published: '2026-10-13',
  updated: '2026-11-29',
  related: ['upominka-nezaplacena-faktura', 'vymahani-nezaplacene-faktury', 'qr-platba-na-fakture'],
  sources: [LATE_PAYMENT_RULES, LATE_PAYMENT_INTEREST, REPO_RATE_HISTORY, LATE_PAYMENT_DECREE],
  blocks: [
    {
      t: 'p',
      text: 'Zákon říká, co platí, když se na splatnosti nedomluvíte, a hlídá i to, aby si velký odběratel nediktoval splatnost několik měsíců. Níže najdeš, jakou splatnost dát na fakturu, jak je to mezi podnikateli a u soukromé osoby, kdy je splatnost delší než 60 dní, kdy je faktura zaplacená včas a jak se počítá úrok z prodlení v roce 2026.',
    },
    { t: 'h2', text: 'Jakou splatnost dát na fakturu' },
    {
      t: 'ul',
      items: [
        '**14 dní** – příklad sjednané lhůty pro menší zakázku',
        '**30 dní** – příklad lhůty s větší rezervou pro zpracování platby',
        '**7 dní a méně** – možnost pro předem dohodnutou krátkou splatnost nebo zálohu',
      ],
    },
    {
      t: 'p',
      text: 'Konkrétní splatnost sjednej předem. Samotné uvedení kratšího data na faktuře obvykle nemění smlouvu, na které jste se dohodli. Začátek běhu lhůty závisí na ujednání a použitelných pravidlech, nikoli vždy na dni vystavení.',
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
      text: 'U spotřebitelů pravidlo 30 dní neplatí. Když splatnost nesjednáte, můžeš zaplacení požadovat hned a zákazník má zaplatit bez zbytečného odkladu. Proto na fakturu pro soukromou osobu vždy napiš konkrétní datum splatnosti. Údaje na dokladu pro nepodnikatele rozebírá článek [faktura fyzické osobě](/blog/faktura-fyzicke-osobe).',
    },
    { t: 'h2', text: 'Kdy je faktura zaplacená včas' },
    {
      t: 'ul',
      items: [
        'Bezhotovostní platba je zaplacená **připsáním na tvůj účet**, ne odesláním z účtu klienta',
        'Když poslední den lhůty připadne na víkend nebo svátek, zohledni pravidla počítání času; pevně sjednané datum splatnosti automaticky neposouvej. Platbu naplánuj s rezervou',
        'Platba pod špatným variabilním symbolem je zaplacená, jen ji musíš dohledat. Pomůže [QR platba](/blog/qr-platba-na-fakture), se kterou klient nic nepřepisuje',
      ],
    },
    { t: 'h2', text: 'Úrok z prodlení v roce 2026' },
    {
      t: 'p',
      text: 'U peněžitého dluhu v prodlení může věřitel, který řádně splnil své povinnosti, požadovat úrok z prodlení. Není-li platně sjednána jiná sazba, zákonná roční sazba odpovídá **repo sazbě ČNB k prvnímu dni pololetí, ve kterém prodlení začalo, plus 8 procentních bodů**. Pro tento dluh ji další změna repo sazby nemění.',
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
    {
      t: 'p',
      text: 'Zvýšení 2T repo sazby ČNB od 6. listopadu 2026 na 4,00 % už začaté prodlení ve druhém pololetí 2026 nemění. Pro prodlení, které začne v prvním pololetí 2027, bude rozhodovat repo sazba k 1. lednu 2027. Jak pohledávku vymáhat, když klient po upomínkách neplatí, popisuje článek [vymáhání nezaplacené faktury](/blog/vymahani-nezaplacene-faktury).',
    },
    { t: 'tool', id: 'late-payment' },
    { t: 'h2', text: 'Jak dostat zaplaceno včas' },
    {
      t: 'ol',
      items: [
        'Domluv splatnost předem a napiš ji do nabídky i objednávky.',
        'Fakturu pošli hned po dodání, ne na konci měsíce.',
        'Přidej na fakturu QR kód, ať klient platí na dvě kliknutí.',
        'U větších zakázek chtěj zálohu, viz [zálohová faktura](/blog/zalohova-faktura-nebo-danovy-doklad).',
        'Pár dní po splatnosti pošli slušnou upomínku podle [vzoru upomínky nezaplacené faktury](/blog/upominka-nezaplacena-faktura).',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Jaká je zákonná splatnost faktury?', a: 'Mezi podnikateli 30 dní od doručení faktury nebo od dodání, pokud jste si nedomluvili jinou. U soukromé osoby bez sjednané splatnosti můžeš zaplacení chtít hned.' },
        { q: 'Může být splatnost faktury 90 dní?', a: 'Mezi podnikateli jen tehdy, když je výslovně sjednaná a není vůči dodavateli hrubě nespravedlivá. Jinak se můžeš dovolat její neplatnosti a platí zákonných 30 dní.' },
        { q: 'Od kdy se počítá splatnost faktury?', a: 'Podle smlouvy nebo objednávky. Není-li u dodání zboží či služby mezi podnikateli sjednána jinak, zákonná třicetidenní lhůta závisí na doručení faktury, dodání a případně sjednaném převzetí či ověření plnění. Samotné datum vystavení není univerzální začátek lhůty.' },
        { q: 'Kolik je úrok z prodlení v roce 2026?', a: '11,50 % ročně, pokud prodlení začalo v prvním pololetí 2026, a 11,75 % ročně, pokud začalo ve druhém pololetí. Je to repo sazba ČNB k prvnímu dni pololetí plus 8 procentních bodů. Zvýšení repo sazby od 6. listopadu 2026 na 4,00 % tuto sazbu pro rok 2026 nemění.' },
        { q: 'Je faktura zaplacená včas, když ji klient odeslal v den splatnosti?', a: 'Ne. Peněžitý dluh je splněný připsáním peněz na účet věřitele. Když peníze dorazí den po splatnosti, je klient v prodlení.' },
        { q: 'Co když splatnost připadne na víkend?', a: 'Rozlišuj poslední den počítané lhůty a pevné datum sjednané ve smlouvě. Nepředpokládej automaticky posun každého data splatnosti; pro včasné připsání odešli platbu s rezervou a ověř konkrétní ujednání.' },
      ],
    },
    {
      t: 'tip',
      title: 'Splatnost hlídá Fakturo',
      text: 'Splatnost nastavíš jedním kliknutím na 7, 14 nebo 30 dní. Fakturo pak hlídá, které faktury jsou po splatnosti, páruje platby z výpisu banky a v [plánu Pro](/cenik) samo posílá upomínky. [Začni zdarma](/sign-up).',
    },
  ],
}
