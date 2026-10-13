import type { Post } from '../types'

export const jakVystavitFakturu: Post = {
  slug: 'jak-vystavit-fakturu',
  title: 'Jak vystavit fakturu krok za krokem',
  seoTitle: 'Jak vystavit fakturu (i online zdarma): návod krok za krokem 2026 – Fakturo',
  description:
    'Jak vystavit první fakturu jako OSVČ. Co potřebuješ, jak fakturu vyplnit a očíslovat, kdy ji poslat, jakou dát splatnost a jak dlouho faktury schovávat.',
  category: 'Základy fakturace',
  published: '2026-10-12',
  updated: '2026-10-13',
  related: ['vzor-faktury', 'nalezitosti-faktury', 'qr-platba-na-fakture'],
  blocks: [
    {
      t: 'p',
      text: 'První faktura vypadá složitě, ale zabere pár minut. Stačí vědět, jaké údaje na ni patří a jestli jsi plátce DPH. Tady je celý postup od prázdného papíru po zaplacení.',
    },
    { t: 'h2', text: 'Co potřebuješ než začneš' },
    {
      t: 'ul',
      items: [
        '**IČO** – dostaneš ho se živnostenským oprávněním',
        '**Bankovní účet**, na který ti klient pošle peníze',
        '**IČO odběratele** – název a adresu firmy najdeš v registru ARES',
        '**Jasno v DPH** – jestli jsi plátce, nebo neplátce, protože podle toho vypadá faktura',
      ],
    },
    { t: 'h2', text: 'Vystavení faktury krok za krokem' },
    {
      t: 'ol',
      items: [
        'Otevři [generátor faktur](/generator), nebo si stáhni [vzor faktury](/blog/vzor-faktury) v PDF, [Wordu nebo Excelu](/blog/faktura-excel-word).',
        'Vyplň své údaje: jméno, adresu a IČO. Plátce DPH doplní DIČ.',
        'Zadej IČO odběratele. V generátoru se název a adresa doplní z ARESu samy.',
        'Dej faktuře číslo z vlastní číselné řady a vyplň datum vystavení a splatnosti.',
        'Přidej položky. Popiš, co jsi dodal, množství a cenu za jednotku.',
        'Zkontroluj částku k úhradě, číslo účtu a variabilní symbol a ulož fakturu jako PDF.',
      ],
    },
    { t: 'h2', text: 'Číslování faktur' },
    {
      t: 'p',
      text: 'Formát si zvolíš sám, třeba 20260001 nebo 2026-001. Důležité je, aby se čísla neopakovala a šla po sobě. Formáty, víc řad a vztah k variabilnímu symbolu rozebírá článek [číslování faktur](/blog/cislovani-faktur). Vystavenou fakturu proto nemaž, ani když se zakázka zruší. Místo toho vystav [opravný doklad nebo dobropis](/blog/opravny-danovy-doklad-dobropis), aby v řadě nevznikla díra.',
    },
    { t: 'h2', text: 'Kdy fakturu vystavit' },
    {
      t: 'p',
      text: 'Plátce DPH musí daňový doklad vystavit do 15 dnů ode dne uskutečnění zdanitelného plnění ([DUZP](/blog/duzp-datum-zdanitelneho-plneni)) nebo přijetí platby. Neplátci zákon lhůtu nedává, ale čím dřív fakturu pošleš, tím dřív dostaneš zaplaceno. Nejlepší je vystavit ji hned po dodání práce.',
    },
    { t: 'h2', text: 'Splatnost faktury' },
    {
      t: 'p',
      text: 'Splatnost si domluvíš s klientem, nejčastěji je 14 dní. Když ji nesjednáte, platí mezi podnikateli zákonných 30 dní. Delší než 60 dní může být jen tehdy, když to není vůči dodavateli hrubě nespravedlivé. Podrobnosti i aktuální úrok z prodlení najdeš v článku [splatnost faktury](/blog/splatnost-faktury). Když klient nezaplatí včas, pošli [upomínku](/blog/upominka-nezaplacena-faktura).',
    },
    { t: 'h2', text: 'Jak fakturu poslat' },
    {
      t: 'p',
      text: 'Stačí PDF e-mailem, vzor průvodního textu najdeš v článku [jak poslat fakturu e-mailem](/blog/jak-poslat-fakturu-emailem). Razítko ani podpis zákon nevyžaduje. Platbu zrychlí [QR kód na faktuře](/blog/qr-platba-na-fakture), který klient jen naskenuje v bankovní aplikaci a nic nepřepisuje.',
    },
    { t: 'h2', text: 'Jak dlouho faktury schovávat' },
    {
      t: 'p',
      text: 'Plátce DPH musí daňové doklady uchovávat 10 let od konce roku, ve kterém se plnění uskutečnilo. Neplátce je potřebuje aspoň po dobu, kdy může finanční úřad daň z příjmů doměřit, což jsou obvykle 3 roky od podání přiznání a lhůta se může prodloužit. Nejjednodušší je mít všechny faktury uložené 10 let.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Kolik stojí vystavit fakturu?', a: 'Nic. V [generátoru faktur](/generator) vystavíš fakturu zdarma a bez registrace.' },
        { q: 'Musí být faktura podepsaná?', a: 'Ne. Podpis ani razítko nejsou povinné, faktura v PDF poslaná e-mailem je v pořádku.' },
        { q: 'Můžu fakturu vystavit v eurech?', a: 'Ano. Plátce DPH ale musí uvést DPH i v korunách, přepočtenou kurzem ČNB. Fakturo to na faktuře doplní samo. Víc v článku [faktura v eurech](/blog/faktura-v-eurech).' },
        { q: 'Co když na faktuře udělám chybu?', a: 'Vystavenou fakturu nepřepisuj. Vystav [opravný daňový doklad nebo dobropis](/blog/opravny-danovy-doklad-dobropis), který na původní fakturu odkáže.' },
        { q: 'Co musí faktura obsahovat?', a: 'Kompletní seznam povinných údajů najdeš v článku [náležitosti faktury](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Další faktury rychleji',
      text: 'Ve Fakturu si uložíš klienty i položky a každou další fakturu vystavíš za pár vteřin. Čísla přiděluje Fakturo samo a hlídá i splatnost. Začni [zdarma](/sign-up).',
    },
  ],
}
