import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE, INVOICE_IDENTIFICATION } from '../sources'

export const nalezitostiFaktury: Post = {
  slug: 'nalezitosti-faktury',
  title: 'Náležitosti faktury 2026: plátce i neplátce DPH',
  seoTitle: 'Náležitosti faktury 2026: co musí obsahovat – Fakturo',
  description:
    'Co musí obsahovat faktura od neplátce a od plátce DPH. Přehled povinných údajů, vzory obou faktur ke stažení a nejčastější chyby, kvůli kterým se faktura vrací.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-11-16',
  related: ['faktura-neplatce-dph', 'duzp-datum-zdanitelneho-plneni', 'cislovani-faktur'],
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE, INVOICE_IDENTIFICATION],
  blocks: [
    {
      t: 'p',
      text: '[Faktura](/blog/co-je-faktura) je doklad, podle kterého ti klient platí a podle kterého si ty i on vedete účetnictví. Když na ní chybí povinný údaj, klient ji může vrátit a platba se zdrží. Chyby v daňovém dokladu mohou zkomplikovat prokazování nároku na odpočet DPH.',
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
      text: 'Seznam výše je praktický checklist, ne výčet povinných údajů každého dokladu. **Splatnost, bankovní účet a variabilní symbol nejsou obecně povinné zákonné náležitosti faktury.** Pro obchodní listiny podnikatele řeší § 435 občanského zákoníku jeho identifikaci a zápis v rejstříku nebo evidenci. Pokud jde o účetní doklad, použije se i § 11 zákona o účetnictví. Daňový doklad plátce DPH se řídí § 29 zákona o DPH. Vlastní doklad vyplníš v [generátoru faktur zdarma](/generator) nebo podle návodu [jak vystavit fakturu online](/vystavit-fakturu-online); níže je vzor pro neplátce. Přehled vystavených dokladů máš ve [fakturách online](/faktury-online).',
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
    {
      t: 'faq',
      items: [
        { q: 'Jaké náležitosti musí mít faktura neplátce DPH?', a: 'Záleží na druhu dokladu. Podnikatel uvádí své identifikační údaje a zápis v rejstříku nebo evidenci podle § 435 občanského zákoníku. U účetního dokladu se přidají náležitosti § 11 zákona o účetnictví. Splatnost, účet a variabilní symbol jsou praktické údaje pro platbu, nikoli obecně povinné náležitosti každé faktury. Neplátce u běžného tuzemského plnění nevyčísluje DPH.' },
        { q: 'Musí být na faktuře razítko nebo podpis?', a: 'Razítko obecně povinné není a zákon o DPH podpis na daňovém dokladu nevyžaduje. Účetní doklad ale může potřebovat podpisový záznam podle § 11 zákona o účetnictví; nemusí být vytištěný přímo na zákaznickém PDF.' },
        { q: 'Může být faktura jen v elektronické podobě?', a: 'Ano. Elektronická faktura je rovnocenná papírové, pokud s ní odběratel souhlasí. Většina firem to tak dnes chce.' },
        { q: 'Jak číslovat faktury?', a: 'Číslo musí být jedinečné a řada by měla jít průběžně za sebou. Běžné je spojení roku a pořadí, například 2026001, 2026002 a tak dál. Víc v článku [číslování faktur](/blog/cislovani-faktur).' },
        { q: 'Do kdy musí plátce vystavit daňový doklad?', a: 'U běžného tuzemského plnění zpravidla do 15 dnů od vzniku povinnosti přiznat daň nebo plnění. U záloh a přeshraničních plnění záleží na podmínkách § 28 zákona o DPH.' },
      ],
    },
    {
      t: 'tip',
      title: 'Ve Fakturu to hlídá formulář',
      text: 'Údaje firmy načteš podle IČO z registru ARES. DPH se počítá podle sazeb položek. Číslo v generátoru zkontroluj podle své řady; v přihlášeném účtu se přiděluje automaticky. Můžeš to vyzkoušet v [bezplatném generátoru faktur](/generator) bez registrace.',
    },
  ],
}
