import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE, TAX_RECORDS, TAX_ASSESSMENT } from '../sources'

export const jakVystavitFakturu: Post = {
  slug: 'jak-vystavit-fakturu',
  title: 'Jak vystavit fakturu jako OSVČ',
  seoTitle: 'Jak vystavit fakturu jako OSVČ: údaje a splatnost | Fakturo',
  description:
    'Co vyplnit na první faktuře, jak ji očíslovat, kdy ji vystavit a jak dlouho ji uchovat. Postup pro OSVČ, plátce i neplátce DPH.',
  answer:
    'Na první fakturu si připrav údaje dodavatele a odběratele, popis práce, cenu a bankovní účet. Pak zvol číslo dokladu a datum splatnosti. U plátce a neplátce DPH se liší to, které údaje na dokladu musí být.',
  category: 'Základy fakturace',
  published: '2026-10-12',
  updated: '2026-11-16',
  related: ['vzor-faktury', 'nalezitosti-faktury', 'faktura-v-mobilu', 'qr-platba-na-fakture', 'faktura-anglicky'],
  howTo: true,
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE, TAX_RECORDS, TAX_ASSESSMENT],
  blocks: [
    {
      t: 'p',
      text: 'Níže najdeš postup pro OSVČ včetně rozdílů pro plátce DPH: co potřebuješ než začneš, vystavení krok za krokem, příklad pro grafika neplátce DPH, číslování, splatnost, odeslání faktury a její archivaci. Pokud chceš rovnou pracovat s formulářem, otevři si [postup vystavení faktury ve Fakturu](/blog/jak-vystavit-fakturu). Jednorázové PDF bez registrace je na stránce [faktura online zdarma](/faktura-online-zdarma); uložené doklady a úhrady najdeš v přehledu [faktur online](/).',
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
        'Otevři [generátor faktur zdarma](/faktura-online-zdarma), nebo si stáhni [vzor faktury v PDF, Wordu a Excelu](/blog/vzor-faktury).',
        'Vyplň své údaje: jméno, adresu a IČO. Plátce DPH doplní DIČ.',
        'Zadej IČO odběratele a klikni na vyhledání v ARES. Načtený název a adresu zkontroluj.',
        'Dej faktuře číslo z vlastní číselné řady a vyplň datum vystavení a splatnosti.',
        'Přidej položky. Popiš, co jsi dodal, množství a cenu za jednotku.',
        'Zkontroluj částku k úhradě, číslo účtu a variabilní symbol a ulož fakturu jako PDF.',
      ],
    },
    { t: 'h2', text: 'Kompletní příklad: grafik, neplátce DPH' },
    {
      t: 'p',
      text: 'Následující zakázka je smyšlená, stejný typ údajů ale použiješ u vlastní první faktury. Grafička Jana Nováková, neplátce DPH, IČO 12345678, vystavuje 13. října 2026 fakturu č. **20260043** studiu Pixel. Splatnost je **14 dní**, variabilní symbol je stejný jako číslo faktury. Tři položky: návrh webu 20 000 Kč, konzultace 4 hodiny po 1 000 Kč a úprava loga 850 Kč. K úhradě je **24 850 Kč**. Na dokladu je poznámka, že dodavatel není plátcem DPH, a QR platba s vyplněným IBANem.',
    },
    {
      t: 'ol',
      items: [
        'Otevři [generátor faktur](/faktura-online-zdarma?neplatce=1) v režimu neplátce, nebo v účtu novou fakturu.',
        'Vyplň dodavatele. Údaje firmy můžeš doplnit z ARESu podle IČO a potom je zkontrolovat.',
        'Stejně doplň odběratele a tři položky s cenami výše.',
        'Zkontroluj číslo 20260043, splatnost za 14 dní a variabilní symbol 20260043.',
        'Stáhni PDF, otevři ho a teprve potom ho pošli klientovi, případně z [mobilu](/blog/faktura-v-mobilu).',
      ],
    },
    {
      t: 'figure',
      src: '/blog/ui/generator-formular.png',
      width: 2880,
      height: 1800,
      alt: 'Ukázka veřejného generátoru faktur ve Fakturu s vyplněnými smyšlenými údaji dodavatele Jany Novákové a tlačítkem Stáhnout PDF',
      caption: 'Krok 1: formulář generátoru bez registrace. Údaje na snímku jsou vymyšlené.',
    },
    {
      t: 'figure',
      src: '/blog/ui/nova-faktura-ares.png',
      width: 2880,
      height: 1800,
      alt: 'Obrazovka nové faktury ve Fakturu: po zadání IČO se v sekci Odběratel doplnil název a adresa z ukázkového ARESu',
      caption: 'Krok 2: doplnění odběratele podle IČO. Na snímku je smyšlená firma, ne výsledek ostrého ARESu.',
    },
    {
      t: 'figure',
      src: '/blog/ui/nova-faktura-polozky.png',
      width: 2880,
      height: 1800,
      alt: 'Položky faktury ve Fakturu: návrh webu, konzultace a úpravy, součet 24 850 Kč a náhled QR platby',
      caption: 'Krok 3: tři položky a součet 24 850 Kč, stejná čísla jako v příkladu.',
    },
    {
      t: 'figure',
      src: '/blog/ui/faktura-pdf-qr.png',
      width: 2880,
      height: 1800,
      alt: 'Náhled PDF faktury se smyšlenými údaji, částkou 24 850 Kč a QR kódem pro platbu',
      caption: 'Krok 4: hotové PDF s QR platbou. Číslo účtu na snímku je vymyšlené a platbu podle něj odeslat nelze.',
    },
    { t: 'tool', id: 'invoice-checker' },
    { t: 'h2', text: 'Číslování faktur' },
    {
      t: 'p',
      text: 'Formát si zvolíš sám, třeba 20260001 nebo 2026-001. Důležité je, aby se čísla neopakovala a šla po sobě. Formáty, víc řad a vztah k variabilnímu symbolu rozebírá článek [číslování faktur](/blog/cislovani-faktur). Vystavené doklady a provedené změny uchovej dohledatelné. Při zrušení zakázky záleží na tom, zda už došlo k plnění, platbě a přiznání daně. Postup opravy ověř podle situace; přehled najdeš v článku [opravný doklad nebo dobropis](/blog/opravny-danovy-doklad-dobropis).',
    },
    { t: 'h2', text: 'Kdy fakturu vystavit' },
    {
      t: 'p',
      text: 'U běžného tuzemského plnění musí plátce DPH vystavit daňový doklad do 15 dnů od vzniku povinnosti přiznat daň nebo plnění. U záloh záleží i na tom, zda vznikla povinnost přiznat daň z přijaté částky. Přeshraniční plnění mají zvláštní pravidla. Podrobnosti najdeš v § 28 zákona o DPH a v článku o [DUZP](/blog/duzp-datum-zdanitelneho-plneni). U neplátce se tato lhůta ze zákona o DPH běžně nepoužije; domluv si předání dokladu s klientem.',
    },
    { t: 'h2', text: 'Splatnost faktury' },
    {
      t: 'p',
      text: 'Splatnost si domluvíš s klientem, nejčastěji je 14 dní. Když ji nesjednáte, platí mezi podnikateli zákonných 30 dní. Delší než 60 dní může být jen tehdy, když to není vůči dodavateli hrubě nespravedlivé. Podrobnosti i aktuální úrok z prodlení najdeš v článku [splatnost faktury](/blog/splatnost-faktury). Když klient nezaplatí včas, pošli [upomínku](/blog/upominka-nezaplacena-faktura).',
    },
    { t: 'h2', text: 'Jak fakturu poslat' },
    {
      t: 'p',
      text: 'Stačí PDF e-mailem, vzor průvodního textu najdeš v článku [jak poslat fakturu e-mailem](/blog/jak-poslat-fakturu-emailem). Zahraničnímu klientovi můžeš vystavit [fakturu v angličtině](/blog/faktura-anglicky). Když doklady předáváš účetní, hodí se i postup [jak poslat fakturu účetní](/blog/jak-poslat-fakturu-ucetni). Než se zakázka potvrdí, můžeš nejdřív poslat [cenovou nabídku](/blog/cenova-nabidka-vzor). Zákon o DPH nevyžaduje podpis na daňovém dokladu. U účetních dokladů ale může být nutný podpisový záznam podle § 11 zákona o účetnictví; nemusí jít o podpis na zákaznickém PDF. Razítko obecně povinné není. Platbu zrychlí [QR kód na faktuře](/blog/qr-platba-na-fakture), který klient jen naskenuje v bankovní aplikaci a nic nepřepisuje.',
    },
    { t: 'h2', text: 'Jak dlouho faktury schovávat' },
    {
      t: 'p',
      text: 'Plátce DPH musí daňové doklady uchovávat 10 let od konce zdaňovacího období, ve kterém se plnění uskutečnilo. U neplátce záleží na vedené evidenci. Účetní doklady se podle zákona o účetnictví běžně uchovávají 5 let; daňovou evidenci je nutné uchovat po dobu, po kterou neuplynula lhůta pro stanovení daně. Její základní délka je 3 roky od lhůty pro podání řádného daňového tvrzení a může se prodloužit. Konkrétní dobu si ověř s účetní podle své situace.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Kolik stojí vystavit fakturu?', a: 'Nic. V [generátoru faktur](/faktura-online-zdarma) vystavíš fakturu zdarma a bez registrace.' },
        { q: 'Musí být faktura podepsaná?', a: 'Zákon o DPH podpis na daňovém dokladu nevyžaduje a razítko obecně povinné není. Účetní doklad může vyžadovat podpisový záznam podle § 11 zákona o účetnictví, který nemusí být vytištěný na zákaznickém PDF.' },
        { q: 'Můžu fakturu vystavit v eurech?', a: 'Ano. Plátce DPH ale musí uvést DPH i v korunách, přepočtenou kurzem ČNB. Fakturo to na faktuře doplní samo. Víc v článku [faktura v eurech](/blog/faktura-v-eurech).' },
        { q: 'Co když na faktuře udělám chybu?', a: 'Záleží na chybě a stavu dokladu. Koncept opravíš před vystavením. U vystaveného dokladu zachovej dohledatelnost změn; ne každá oprava vyžaduje dobropis. Změnu ceny, plnění nebo DPH posuď podle konkrétní situace, viz [opravný daňový doklad](/blog/opravny-danovy-doklad-dobropis).' },
        { q: 'Co musí faktura obsahovat?', a: 'Kompletní seznam toho, [co musí faktura obsahovat](/blog/nalezitosti-faktury), najdeš v článku o náležitostech.' },
      ],
    },
    {
      t: 'tip',
      title: 'Další faktury rychleji',
      text: 'Ve Fakturu si uložíš klienty i položky a každou další fakturu vystavíš za pár vteřin. Čísla přiděluje Fakturo samo a hlídá i splatnost. Začni [zdarma](/sign-up). Jestli vybíráš nástroj, pomůže článek [fakturační program pro OSVČ](/blog/fakturacni-program-pro-osvc).',
    },
  ],
}
