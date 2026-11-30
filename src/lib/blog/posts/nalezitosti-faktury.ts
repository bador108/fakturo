import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE, INVOICE_IDENTIFICATION } from '../sources'

export const nalezitostiFaktury: Post = {
  slug: 'nalezitosti-faktury',
  title: 'Náležitosti faktury 2026: plátce i neplátce DPH',
  seoTitle: 'Náležitosti faktury 2026: co musí obsahovat – Fakturo',
  description:
    'Co musí obsahovat faktura od neplátce i plátce DPH. Přehled povinných údajů, vzory ke stažení a nejčastější chyby, kvůli kterým se faktura vrací.',
  answer:
    'Faktura je doklad, kterým dodavatel vyúčtuje zboží nebo službu a vyzve k zaplacení. Neplátce DPH se u obchodní listiny řídí hlavně § 435 občanského zákoníku: jméno, adresa, IČO a údaj o zápisu. Plátce DPH musí navíc splnit § 29 zákona o DPH, mimo jiné DIČ, základ daně, sazbu, výši daně a DUZP; splatnost, účet a variabilní symbol zákon obecně neukládá.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-11-30',
  related: ['faktura-neplatce-dph', 'jak-vystavit-fakturu', 'vzor-faktury'],
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE, INVOICE_IDENTIFICATION],
  blocks: [
    // Rozšíření od Fakturo SEO (GSC 24. 11. 2026, bod 2): vlož schválený text do existujících bloků.
    // Stránka má převzít význam po 301 z /blog/co-je-faktura (dotazy jako „faktura“ / „faktura osvč“).
    // Žádná nová URL.
    {
      t: 'p',
      text: '**Faktura** je doklad, kterým dodavatel vyúčtuje odběrateli dodané zboží nebo službu a vyzve ho k zaplacení. Pro odběratele je to podklad k platbě a do účetnictví. Když fakturu vystaví plátce DPH, je zároveň **daňovým dokladem**, podle kterého si odběratel může odečíst DPH. Když na ní chybí povinný údaj, klient ji může vrátit a platba se zdrží. Chyby v daňovém dokladu mohou zkomplikovat prokazování nároku na odpočet DPH.',
    },
    // AI návrh – nutná lidská kontrola řádek po řádku (BRIEF-SEO-DEV.md bod 1.2). Sloučeno se starým H2 „Kdo fakturu vystavuje“.
    { t: 'h2', text: 'Co je faktura a kdo ji vystavuje jako OSVČ' },
    {
      t: 'p',
      text: 'Faktura je doklad, kterým dodavatel vyúčtuje zboží nebo službu a vyzve k zaplacení. V Česku ji běžně vystavuje OSVČ i firma, jako plátce i jako neplátce DPH. Samotný zákon slovo „faktura“ jako jediný typ dokladu nedefinuje: u obchodní listiny podnikatele řeší identifikaci § 435 občanského zákoníku ([zákon č. 89/2012 Sb.](https://www.e-sbirka.cz/sb/2012/89)), u daňového dokladu plátce DPH platí § 29 zákona o DPH ([zákon č. 235/2004 Sb.](https://www.e-sbirka.cz/sb/2004/235)). Když fakturu vystaví plátce, je zároveň daňovým dokladem.',
    },
    {
      t: 'p',
      text: 'OSVČ na ni uvádí jméno nebo firmu, adresu, IČO a údaj o zápisu v rejstříku nebo evidenci. Plátce DPH přidá zejména DIČ, datum uskutečnění plnění nebo přijetí úplaty, základ, sazbu a výši daně. Splatnost, číslo účtu a variabilní symbol zákon obecně jako povinné náležitosti neukládá, pro platbu ale chybět nemají. Jak fakturu krok za krokem vyplnit, popisuje návod [jak vystavit fakturu](/blog/jak-vystavit-fakturu). [Vzor faktury ke stažení](/blog/vzor-faktury) je v samostatném článku. Fakturu můžeš vystavit i soukromé osobě, viz [faktura pro fyzickou osobu](/blog/faktura-fyzicke-osobe).',
    },
    { t: 'h2', text: 'Druhy faktur' },
    {
      t: 'ul',
      items: [
        '**Běžná faktura** – vystavuje se po dodání. U plátce DPH je to [daňový doklad](/blog/danovy-doklad)',
        '**Zálohová faktura** neboli [proforma](/blog/zalohova-faktura-nebo-danovy-doklad#proforma-v-mezinarodnim-obchode) – výzva k zaplacení předem, daňovým dokladem není',
        '**Daňový doklad k přijaté platbě** – plátce DPH ho vystaví po přijetí zálohy, viz [zálohová faktura](/blog/zalohova-faktura-nebo-danovy-doklad)',
        '**Opravný daňový doklad a dobropis** – oprava, snížení částky nebo storno vystavené faktury, viz [opravný daňový doklad, dobropis a storno](/blog/opravny-danovy-doklad-dobropis)',
        '**Zjednodušený daňový doklad** – účtenka do 10 000 Kč včetně DPH bez údajů o odběrateli',
        '**Dílčí faktura** – běžná faktura na část zakázky, ne zvláštní typ dokladu. Čísla musí zůstat jedinečná, viz [číslování faktur](/blog/cislovani-faktur)',
        '**Faktura bez DPH** – od neplátce, při přenesené daňové povinnosti nebo do zahraničí, viz [faktura bez DPH](/blog/faktura-bez-dph)',
      ],
    },
    { t: 'h2', text: 'Vydaná a přijatá faktura' },
    {
      t: 'p',
      text: '**Vydaná faktura** je ta, kterou vystavíš ty svému klientovi. Je to tvůj příjem. **Přijatá faktura** je ta, kterou dostaneš od dodavatele, třeba za software nebo služby. Je to tvůj výdaj. Obě si eviduješ, OSVČ v daňové evidenci nebo účetnictví a plátce DPH navíc v evidenci pro DPH.',
    },
    { t: 'h2', text: 'Faktura nebo účtenka' },
    {
      t: 'p',
      text: 'Účtenku dostaneš v obchodě, když platíš hned na místě. Zákazník na ní obvykle uvedený není. Faktura se vystavuje konkrétnímu odběrateli a většinou se platí až později, převodem do data splatnosti. Firmy proto chtějí fakturu, ze které poznají, komu a za co platí.',
    },
    { t: 'h2', text: 'Údaj podle typu dodavatele' },

    {
      t: 'table',
      caption: 'Přehled podle § 29 zákona o DPH, § 435 občanského zákoníku a § 11 zákona o účetnictví. Nejde o úplný výčet každé situace.',
      headers: ['Údaj', 'Plátce DPH (§ 29 ZDPH)', 'Neplátce (§ 435 OZ)', 'Účetní jednotka (§ 11 ZÚ)'],
      rows: [
        ['Identifikace dodavatele', 'Jméno nebo firma, adresa, IČO a DIČ', 'Jméno nebo firma, adresa, IČO a údaj o zápisu v rejstříku nebo evidenci', 'Označení účastníků a identifikace, která umožňuje pojednat o účetním případu'],
        ['Identifikace odběratele', 'Označení a DIČ, pokud mu bylo přiděleno; u zjednodušeného dokladu se rozsah liší', 'Označení odběratele je na obchodní listině praktické a obvyklé; rozsah závisí na druhu dokladu', 'Účastníky účetního případu je potřeba určit tak, aby byl doklad srozumitelný'],
        ['Číslo dokladu', 'Evidenční číslo daňového dokladu', 'Jedinečné číslo je praktické a obvyklé', 'Označení účetního dokladu'],
        ['Data', 'Datum vystavení a datum uskutečnění plnění nebo přijetí úplaty, liší-li se', 'Datum vystavení; DUZP zákon o DPH u běžného tuzemského neplátce nevyžaduje', 'Datum vyhotovení a okamžik uskutečnění účetního případu, není-li shodný'],
        ['Popis plnění a částky', 'Množství, jednotková cena bez DPH, základ, sazba, daň a celková částka', 'Popis plnění a částka k úhradě, bez vyčísleného DPH', 'Popis obsahu účetního případu a jeho peněžní částka'],
        ['Splatnost, účet, variabilní symbol', 'Pro platbu praktické, obecně to není povinná náležitost daňového dokladu', 'Pro platbu praktické, obecně to není povinná náležitost každé faktury', 'Nejsou samy o sobě náležitostí účetního dokladu'],
        ['Podpis', 'Zákon o DPH podpis na daňovém dokladu nevyžaduje', 'Obecně se nevyžaduje', 'Podpisový záznam osoby odpovědné za účetní případ a za zaúčtování; nemusí být na zákaznickém PDF'],
      ],
    },
    { t: 'tool', id: 'invoice-checker' },
    { t: 'h2', text: 'Co na fakturu uvést a co vyžaduje zákon' },
    {
      t: 'ul',
      items: [
        '**Dodavatel** – jméno nebo obchodní firma, adresa sídla nebo místa podnikání a IČO',
        '**Odběratel** – stejné údaje o tom, komu fakturuješ',
        '**Číslo faktury** – jedinečné a nejlépe průběžné, například 20260012 (rok a pořadí)',
        '**Datum vystavení**',
        '**Datum splatnosti**',
        '**Předmět plnění** – co přesně fakturuješ, tedy popis práce nebo zboží',
        '**Částka k úhradě**',
        '**Způsob platby** – číslo účtu a [variabilní symbol](/blog/variabilni-symbol)',
      ],
    },
    {
      t: 'p',
      text: 'Seznam výše je praktický checklist, ne výčet povinných údajů každého dokladu. **Splatnost, bankovní účet a variabilní symbol nejsou obecně povinné zákonné náležitosti faktury.** Pro obchodní listiny podnikatele řeší § 435 občanského zákoníku jeho identifikaci a zápis v rejstříku nebo evidenci. Pokud jde o účetní doklad, použije se i § 11 zákona o účetnictví. Daňový doklad plátce DPH se řídí § 29 zákona o DPH. Vlastní doklad vyplníš v [generátoru faktur zdarma](/faktura-online-zdarma) nebo podle návodu [jak vystavit fakturu](/blog/jak-vystavit-fakturu); níže je vzor pro neplátce.',
    },
    {
      t: 'figure',
      src: '/blog/vzory/faktura-neplatce-dph.webp',
      width: 1400,
      height: 1458,
      alt: 'Vzor faktury neplátce DPH se všemi náležitostmi: dodavatel s IČO, odběratel, číslo faktury, data, položky, částka a platební údaje',
      caption: 'Vzor faktury neplátce DPH.',
      pdf: '/blog/vzory/vzor-faktura-neplatce-dph.pdf',
    },
    { t: 'h2', text: 'Co navíc musí mít plátce DPH' },
    { t: 'p', text: 'U běžného tuzemského zdanitelného plnění, kdy plátce vystavuje řádný daňový doklad, přibývají zejména tyto údaje. U záloh, osvobozených plnění a přenesení daňové povinnosti se rozsah může lišit podle § 29 zákona o DPH:' },
    {
      t: 'ul',
      items: [
        '**DIČ** dodavatele a odběratele, pokud mu bylo přiděleno',
        '**Datum uskutečnění plnění nebo přijetí úplaty**, pokud se liší od data vystavení; pravidla pro [DUZP](/blog/duzp-datum-zdanitelneho-plneni) závisí na druhu plnění',
        '**Množství a jednotková cena** bez DPH',
        '**Základ daně** zvlášť pro každou sazbu DPH',
        '**Sazba DPH** a výše daně v korunách',
        '**Celková částka k úhradě**',
      ],
    },
    {
      t: 'figure',
      src: '/blog/vzory/faktura-platce-dph.webp',
      width: 1400,
      height: 1396,
      alt: 'Vzor faktury plátce DPH: nadpis Faktura – daňový doklad, DIČ obou stran, DUZP, sazba 21 %, základ daně, DPH a celková částka 30 068,50 Kč',
      caption: 'Vzor faktury plátce DPH (daňový doklad) se sazbou 21 %.',
      pdf: '/blog/vzory/vzor-faktura-platce-dph.pdf',
    },
    {
      t: 'p',
      text: 'V Česku jsou od roku 2024 dvě sazby DPH: základní **21 %** a snížená **12 %**. Faktura s více položkami může mít obě, DPH se pak rozepisuje zvlášť pro každou sazbu. Částky si rychle ověříš v [kalkulačce DPH](/kalkulacka-dph). U běžného tuzemského plnění se daňový doklad vystavuje zpravidla **do 15 dnů** od vzniku povinnosti přiznat daň nebo plnění. Přesné podmínky a odlišné lhůty pro přeshraniční plnění stanoví § 28 zákona o DPH.',
    },
    // AI návrh – vyplněný příklad, stejná čísla jako ve vzoru plátce (BRIEF-SEO-DEV.md bod 1.2). Nutná lidská kontrola.
    {
      t: 'p',
      text: 'Vyplněný příklad daňového dokladu plátce (údaje jsou smyšlené, stejné jako ve [vzoru faktury](/blog/vzor-faktury)): Jana Nováková vystavila 1. 10. 2026 studiu Pixel s.r.o. doklad č. 2026/043. Základ DPH 24 850 Kč, DPH 21 % je 5 218,50 Kč, k úhradě 30 068,50 Kč. DUZP je stejný jako datum vystavení. Podrobný rozpis položek je v článku se vzory.',
    },
    // Skutečný doklad vykreslený stejným kódem jako PDF v appce, smyšlené údaje (stejné jako ve vzoru). Čísla doplněna do obrázku.
    // Návrh textu – nutná lidská kontrola řádek po řádku.
    {
      t: 'figure',
      src: '/screenshots/faktury/faktura-platce-popisky.webp',
      width: 1588,
      height: 1602,
      alt: 'Faktura – daňový doklad č. 2026/043 od Jany Novákové pro Pixel s.r.o. s očíslovanými náležitostmi 1 až 13: označení a číslo dokladu, datum vystavení, DUZP, dodavatel s IČO a DIČ, odběratel, položky, sazba 21 %, základ a DPH, částka 30 068,50 Kč, platební údaje a zápis v živnostenském rejstříku',
      caption: 'Doklad 2026/043 z Fakturo s očíslovanými údaji. Co které číslo znamená, je v tabulce pod obrázkem.',
    },
    {
      t: 'table',
      caption: 'Údaje na ukázkovém daňovém dokladu a odkud povinnost plyne. Jen některé jsou povinné ze zákona, zbytek usnadňuje platbu.',
      headers: ['Číslo', 'Údaj na dokladu', 'Proč tam je'],
      rows: [
        ['1', 'Označení „Faktura – daňový doklad“', 'Praktické, přesný název zákon nepředepisuje'],
        ['2', 'Evidenční číslo dokladu 2026/043', '§ 29 zákona o DPH'],
        ['3', 'Datum vystavení', '§ 29 zákona o DPH'],
        ['4', 'DUZP', '§ 29 zákona o DPH, pokud se liší od data vystavení'],
        ['5', 'Dodavatel: jméno, adresa, IČO', '§ 29 zákona o DPH a § 435 občanského zákoníku'],
        ['6', 'DIČ dodavatele', '§ 29 zákona o DPH'],
        ['7', 'Odběratel: název, adresa, IČO a DIČ', '§ 29 zákona o DPH (DIČ, pokud ho odběratel má)'],
        ['8', 'Popis plnění, množství a jednotková cena bez DPH', '§ 29 zákona o DPH'],
        ['9', 'Sazba DPH u položky', '§ 29 zákona o DPH'],
        ['10', 'Základ daně a výše DPH', '§ 29 zákona o DPH'],
        ['11', 'Částka k úhradě 30 068,50 Kč', 'Praktické, klient ví, kolik zaplatit'],
        ['12', 'Bankovní účet, variabilní symbol, způsob platby a QR platba', 'Praktické, zákon je nevyžaduje'],
        ['13', 'Zápis v živnostenském rejstříku', '§ 435 občanského zákoníku'],
      ],
    },
    // AI návrh – nutná lidská kontrola řádek po řádku (BRIEF-SEO-DEV.md bod 1.2).
    { t: 'h2', text: 'Náležitosti elektronické faktury' },
    {
      t: 'p',
      text: 'Faktura může být jen v elektronické podobě, pokud s tím odběratel souhlasí. PDF je elektronická faktura v tom smyslu, že jde o doklad v elektronické podobě; povinné údaje jsou stejné jako u papírového dokladu. Strukturovaný formát typu ISDOC je něco jiného: hodí se, když doklad bere účetní software. Rozdíl a kdy e-fakturu vyžaduje stát popisuje článek [elektronická faktura a ISDOC](/blog/elektronicka-faktura-isdoc).',
    },
    { t: 'h2', text: 'Zjednodušený daňový doklad' },
    {
      t: 'p',
      text: 'Když celková částka včetně DPH nepřesáhne **10 000 Kč**, může plátce vystavit zjednodušený daňový doklad. Může vynechat označení a DIČ odběratele, jednotkovou cenu bez daně a základ daně. Rozsah ostatních údajů a výluky stanoví § 30 a § 30a zákona o DPH; samotná cena včetně daně nestačí. Typicky jde o účtenky z obchodu nebo pokladny. Další druhy daňových dokladů popisuje článek [daňový doklad](/blog/danovy-doklad).',
    },
    { t: 'h2', text: 'Jak poznat plátce DPH' },
    {
      t: 'p',
      text: 'Stav plátce DPH zkontroluj v [registru DPH Finanční správy](https://adisspr.mfcr.cz/adistc/adis/idpr_pub/dpr/uvod.faces). Samotná přítomnost DIČ na faktuře plátcovství nepotvrzuje, protože DIČ má i identifikovaná osoba. Nárok na odpočet a případné ručení závisejí na dalších zákonných podmínkách.',
    },
    { t: 'h2', text: 'Nejčastější chyby' },
    {
      t: 'ul',
      items: [
        'U plátce DPH chybí datum uskutečnění zdanitelného plnění',
        'Špatné IČO nebo neaktuální adresa odběratele',
        'Dvě faktury se stejným číslem',
        'Chybí variabilní symbol, takže se platba nespáruje s fakturou',
        'DPH je spočtené z celkové částky místo po jednotlivých sazbách',
      ],
    },
    { t: 'h2', text: 'Jak dlouho faktury uchovávat' },
    {
      t: 'p',
      text: 'Plátce DPH musí daňové doklady uchovávat 10 let od konce roku, ve kterém se plnění uskutečnilo. Neplátce je potřebuje aspoň po dobu, kdy může finanční úřad doměřit daň z příjmů. Nejjednodušší je uchovávat všechny vydané i přijaté faktury 10 let.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Jaké náležitosti musí mít faktura neplátce DPH?', a: 'Záleží na druhu dokladu. Podnikatel uvádí své identifikační údaje a zápis v rejstříku nebo evidenci podle § 435 občanského zákoníku. U účetního dokladu se přidají náležitosti § 11 zákona o účetnictví. Splatnost, účet a variabilní symbol jsou praktické údaje pro platbu, nikoli obecně povinné náležitosti každé faktury. Neplátce u běžného tuzemského plnění nevyčísluje DPH.' },
        { q: 'Musí být na faktuře razítko nebo podpis?', a: 'Razítko obecně povinné není a zákon o DPH podpis na daňovém dokladu nevyžaduje. U účetního dokladu může být nutný podpisový záznam podle § 11 zákona o účetnictví; nemusí být vytištěný přímo na zákaznickém PDF. Elektronickou fakturu můžeš poslat jako PDF, pokud s tím odběratel souhlasí.' },
        { q: 'Může být faktura jen v elektronické podobě?', a: 'Ano, faktura může být jen elektronická, pokud s tím odběratel souhlasí. Povinné údaje jsou stejné jako u papírového dokladu. Běžné PDF není totéž co strukturovaný formát typu ISDOC, který umí načíst účetní program. Rozdíl popisuje článek [elektronická faktura a ISDOC](/blog/elektronicka-faktura-isdoc). Razítko ani vlastnoruční podpis zákon o DPH na daňovém dokladu nevyžaduje.' },
        { q: 'Jak číslovat faktury?', a: 'Číslo daňového dokladu musí být jedinečné a řada by měla jít průběžně za sebou, aby byl doklad dohledatelný. Běžné je spojení roku a pořadí, například 2026001, 2026002. Zákon nepředepisuje přesný tvar čísla, jen jeho funkci. Podrobnosti a typické chyby jsou v článku [číslování faktur](/blog/cislovani-faktur).' },
        { q: 'Do kdy musí plátce vystavit daňový doklad?', a: 'U běžného tuzemského plnění, u kterého zákon ukládá daňový doklad vystavit, je lhůta zpravidla 15 dnů od vzniku povinnosti přiznat daň nebo od uskutečnění plnění, podle § 28 zákona o DPH. U přijaté zálohy a u některých přeshraničních plnění se počátek lhůty liší. Neplátce tuto lhůtu z zákona o DPH u běžné tuzemské faktury nemá.' },
      ],
    },
    {
      t: 'tip',
      title: 'Ve Fakturu to hlídá formulář',
      text: 'Údaje firmy načteš podle IČO z registru ARES. DPH se počítá podle sazeb položek. Číslo v generátoru zkontroluj podle své řady; v přihlášeném účtu se přiděluje automaticky. Můžeš to vyzkoušet v [bezplatném generátoru faktur](/faktura-online-zdarma) bez registrace.',
    },
  ],
}
