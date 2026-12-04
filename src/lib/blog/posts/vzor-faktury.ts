import type { ArticleSource, Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE } from '../sources'

// Údaje z tohoto článku (náležitosti dokladu, identifikace podnikatele, sazby DPH) porovnané se zněním předpisů 4. 12. 2026.
const CHECKED = '2026-12-04'
const SOURCES: ArticleSource[] = [
  { ...VAT_ACT, detail: '§ 29: náležitosti daňového dokladu. § 47: sazby daně, základní 21 % a snížená 12 %.', checked: CHECKED },
  { ...ACCOUNTING_ACT, detail: '§ 11: náležitosti účetního dokladu včetně podpisového záznamu osoby odpovědné za účetní případ.', checked: CHECKED },
  { ...CIVIL_CODE, detail: '§ 435: jméno, sídlo a identifikační údaje podnikatele na obchodních listinách.', checked: CHECKED },
]

export const vzorFaktury: Post = {
  slug: 'vzor-faktury',
  title: 'Vzor faktury 2026: PDF, Word a Excel ke stažení',
  seoTitle: 'Vzor faktury 2026 zdarma: PDF, Word a Excel – Fakturo',
  description:
    'Vzory faktur pro plátce i neplátce DPH v PDF, Wordu a Excelu. Zálohová faktura v PDF. Vyber správný soubor, uprav údaje a zkontroluj doklad před odesláním.',
  answer:
    'Vzor faktury vybereš podle toho, zda jsi plátce DPH, neplátce, nebo žádáš o zálohu. Soubory ve Wordu a Excelu slouží k úpravě, v PDF je vyplněná ukázka. U zahraničí, reverse charge nebo osvobozeného plnění samotný název staženého souboru nestačí, postup se liší.',
  category: 'Základy fakturace',
  published: '2026-10-12',
  updated: '2026-12-04',
  related: ['faktura-neplatce-dph', 'faktura-bez-dph', 'nalezitosti-faktury', 'cislovani-faktur', 'opravny-danovy-doklad-dobropis'],
  sources: SOURCES,
  blocks: [
    // Rozšíření od Fakturo SEO (GSC 24. 11. 2026, body 1 a 9): vlož schválený text do existujících bloků.
    // Posílit šablony PDF/Word/Excel v perexu (první odstavec + description). Typový vzor „faktura plátce DPH“
    // už má sekci, soubory i obrázek níže — nerozdělovat na novou URL, jen doplnit schválený text/soubor.
    {
      t: 'p',
      text: 'Tenhle článek pomáhá vybrat správný vzor a vyplnit ho; kdo chce jen rychlý přehled souborů ke stažení bez výkladu, najde ho na stránce [šablony faktur ke stažení](/sablony-faktur). Vyber vzor podle toho, zda vystavuješ fakturu jako plátce DPH, neplátce nebo žádáš o zálohu. Word a Excel slouží k úpravě, v PDF najdeš vyplněnou ukázku. Hotové PDF z vlastních údajů můžeš vytvořit rovnou v [generátoru faktur bez registrace](/faktura-online-zdarma). Kdy stačí jednorázové PDF a kdy se hodí účet, shrnuje stránka [faktura online zdarma](/faktura-online-zdarma).',
    },
    {
      t: 'downloads',
      title: 'Vzory faktur ke stažení zdarma',
      items: [
        { href: '/blog/vzory/vzor-faktury-neplatce-dph.xlsx', label: 'Faktura neplátce DPH – šablona v Excelu se vzorci', format: 'Excel' },
        { href: '/blog/vzory/vzor-faktury-platce-dph.xlsx', label: 'Faktura plátce DPH – šablona v Excelu, DPH se spočítá samo', format: 'Excel' },
        { href: '/blog/vzory/vzor-faktury-neplatce-dph.docx', label: 'Faktura neplátce DPH – šablona ve Wordu', format: 'Word' },
        { href: '/blog/vzory/vzor-faktury-platce-dph.docx', label: 'Faktura plátce DPH – šablona ve Wordu', format: 'Word' },
        { href: '/blog/vzory/vzor-faktura-neplatce-dph.pdf', label: 'Faktura neplátce DPH – vzor v PDF', format: 'PDF' },
        { href: '/blog/vzory/vzor-faktura-platce-dph.pdf', label: 'Faktura plátce DPH – vzor v PDF', format: 'PDF' },
        { href: '/blog/vzory/vzor-zalohova-faktura.pdf', label: 'Zálohová faktura – vzor v PDF', format: 'PDF' },
        { href: '/blog/vzory/vzor-zalohova-faktura.xlsx', label: 'Zálohová faktura – šablona v Excelu', format: 'Excel' },
        { href: '/blog/vzory/vzor-zalohova-faktura.docx', label: 'Zálohová faktura – šablona ve Wordu', format: 'Word' },
      ],
    },
    {
      t: 'table',
      caption: 'Soubory ke stažení. Velikosti jsou skutečné velikosti souborů na webu k 4. 12. 2026.',
      headers: ['Soubor', 'Formát', 'Pro koho', 'Velikost'],
      rows: [
        ['[Faktura neplátce DPH](/blog/vzory/vzor-faktura-neplatce-dph.pdf)', 'PDF, vyplněná ukázka', 'Neplátce DPH, běžná tuzemská faktura', '33,1 kB'],
        ['[Faktura neplátce DPH](/blog/vzory/vzor-faktury-neplatce-dph.docx)', 'Word', 'Neplátce DPH, který chce upravit text a rozvržení', '37,8 kB'],
        ['[Faktura neplátce DPH](/blog/vzory/vzor-faktury-neplatce-dph.xlsx)', 'Excel se vzorci', 'Neplátce DPH, který chce mít součet položek spočítaný', '7,7 kB'],
        ['[Faktura plátce DPH](/blog/vzory/vzor-faktura-platce-dph.pdf)', 'PDF, vyplněná ukázka', 'Plátce DPH, daňový doklad s rozpisem DPH', '35,3 kB'],
        ['[Faktura plátce DPH](/blog/vzory/vzor-faktury-platce-dph.docx)', 'Word', 'Plátce DPH, který chce upravit text a rozvržení', '37,9 kB'],
        ['[Faktura plátce DPH](/blog/vzory/vzor-faktury-platce-dph.xlsx)', 'Excel, DPH se spočítá samo', 'Plátce DPH, který chce mít základ a DPH spočítané', '8,1 kB'],
        ['[Zálohová faktura](/blog/vzory/vzor-zalohova-faktura.pdf)', 'PDF, vyplněná ukázka', 'Kdo žádá o platbu předem, zálohová faktura není daňový doklad', '32,9 kB'],
        ['[Zálohová faktura](/blog/vzory/vzor-zalohova-faktura.docx)', 'Word', 'Kdo žádá o platbu předem a chce upravit text', '37,7 kB'],
        ['[Zálohová faktura](/blog/vzory/vzor-zalohova-faktura.xlsx)', 'Excel', 'Kdo žádá o platbu předem a chce mít součet spočítaný', '7,9 kB'],
      ],
    },
    {
      t: 'p',
      text: 'Poslední kontrola zákonných údajů: 4. 12. 2026. Porovnali jsme náležitosti daňového dokladu (§ 29 zákona o DPH), identifikaci podnikatele na dokladu (§ 435 občanského zákoníku) a sazby DPH, tedy základní 21 % a sníženou 12 % (§ 47 zákona o DPH). Odkazy na předpisy a datum porovnání jsou dole v části Zdroje.',
    },
    { t: 'h2', text: 'Který vzor pro koho' },
    {
      t: 'table',
      caption: 'Vyber soubor podle režimu DPH a toho, jestli žádáš o zálohu. Samotný název souboru neurčuje daňový režim zahraničí nebo reverse charge.',
      headers: ['Situace', 'Vzor', 'Formáty', 'Kam dál'],
      rows: [
        ['Běžná tuzemská faktura neplátce DPH', 'Faktura neplátce DPH', 'PDF, Word, Excel', '[Postup a kontrola údajů](/blog/faktura-neplatce-dph)'],
        ['Faktura plátce DPH (daňový doklad)', 'Faktura plátce DPH', 'PDF, Word, Excel', '[Náležitosti a DUZP](/blog/nalezitosti-faktury)'],
        ['Platba předem', 'Zálohová faktura', 'PDF, Word, Excel', '[Zálohová faktura a daňový doklad](/blog/zalohova-faktura-nebo-danovy-doklad)'],
        ['Nabídka před zakázkou', 'Cenová nabídka není faktura', 'Postup v samostatném článku', '[Vzor cenové nabídky](/blog/cenova-nabidka-vzor)'],
      ],
    },
    { t: 'h2', text: 'Jaký vzor faktury zvolit' },
    {
      t: 'ul',
      items: [
        'Běžná tuzemská faktura neplátce DPH: vyber soubor označený „neplátce DPH“. Údaje a postup vysvětluje [faktura neplátce DPH](/blog/faktura-neplatce-dph).',
        'Faktura plátce DPH: vyber variantu pro plátce s rozpisem daně. K datům dokladu pomůže vysvětlení [DUZP](/blog/duzp-datum-zdanitelneho-plneni).',
        'Platba předem: stáhni vzor zálohové faktury v PDF, Wordu nebo Excelu. Další kroky najdeš v průvodci [zálohovou fakturou a daňovým dokladem](/blog/zalohova-faktura-nebo-danovy-doklad).',
      ],
    },
    {
      t: 'p',
      text: 'U zahraničí, reverse charge nebo osvobozeného plnění si nejprve vyber odpovídající postup v přehledu [faktur bez DPH](/blog/faktura-bez-dph). Samotný název staženého souboru tyto situace neřeší.',
    },
    { t: 'h2', text: 'Vzor faktury pro neplátce DPH' },
    {
      t: 'p',
      text: 'Vzor pro běžnou tuzemskou fakturu neplátce obsahuje údaje dodavatele a odběratele, položky, částku a platební údaje. Podrobnou kontrolu údajů najdeš v postupu pro [fakturu neplátce DPH](/blog/faktura-neplatce-dph).',
    },
    {
      t: 'figure',
      src: '/blog/vzory/faktura-neplatce-dph.webp',
      width: 1400,
      height: 1458,
      alt: 'Vzor faktury neplátce DPH: dodavatel s IČO, odběratel, číslo faktury, datum vystavení a splatnosti, položky, částka k úhradě a QR platba',
      caption: 'Vzor faktury neplátce DPH.',
      pdf: '/blog/vzory/vzor-faktura-neplatce-dph.pdf',
    },
    // AI návrh – nutná lidská kontrola řádek po řádku (BRIEF-SEO-DEV.md bod 1.1).
    {
      t: 'p',
      text: 'Ve vzoru neplátce má tentýž dodavatel a odběratel fakturu č. 2026/042 bez vyčísleného DPH. Položky jsou stejné, k úhradě je 24 850 Kč, variabilní symbol 2026042. Na dokladu je věta, že dodavatel není plátcem DPH. IČO dodavatele a údaj o zápisu v evidenci řeší § 435 občanského zákoníku ([e-sbírka, zákon č. 89/2012 Sb.](https://www.e-sbirka.cz/sb/2012/89)).',
    },
    {
      t: 'p',
      text: 'Na ukázkovém PDF je vyplněné i pole DUZP (1. 10. 2026). Zákon o DPH ho u běžného tuzemského neplátce jako povinný údaj nevyžaduje; ve vzoru je datum uvedené pro úplnost ukázky, ne jako zákonná povinnost neplátce.',
    },
    { t: 'h2', text: 'Vzor faktury pro plátce DPH' },
    {
      t: 'p',
      text: 'Faktura plátce je zároveň daňový doklad. Navíc obsahuje DIČ, datum uskutečnění zdanitelného plnění (DUZP) a rozpis základu daně a DPH podle sazeb.',
    },
    {
      t: 'figure',
      src: '/blog/vzory/faktura-platce-dph.webp',
      width: 1400,
      height: 1396,
      alt: 'Vzor faktury plátce DPH: nadpis Faktura – daňový doklad, DIČ obou stran, DUZP, sazba 21 %, základ daně, DPH a celková částka',
      caption: 'Vzor faktury plátce DPH (daňový doklad).',
      pdf: '/blog/vzory/vzor-faktura-platce-dph.pdf',
    },
    // AI návrh – nutná lidská kontrola řádek po řádku (BRIEF-SEO-DEV.md bod 1.1).
    {
      t: 'p',
      text: 'Níže je vyplněný příklad z našeho vzoru v PDF. Údaje jsou smyšlené, nejde o skutečnou zakázku.',
    },
    {
      t: 'p',
      text: 'Jana Nováková (OSVČ, plátce DPH) vystavila 1. 10. 2026 studiu Pixel s.r.o. daňový doklad č. 2026/043. Dodavatel: Korunní 12, 120 00 Praha 2, IČO 27182818, DIČ CZ8501011234. Odběratel: Vinohradská 48, 130 00 Praha 3, IČO 31415926, DIČ CZ31415926. DUZP je stejný jako datum vystavení, splatnost 15. 10. 2026. Položky: redesign webu — návrh a kódování, 1 ks za 18 000 Kč bez DPH; konzultace, 5 hodin po 1 370 Kč bez DPH. Základ DPH 24 850 Kč, DPH 21 % je 5 218,50 Kč, k úhradě 30 068,50 Kč. Variabilní symbol 2026043, platba převodem, na dokladu je QR platba.',
    },
    // Skutečný doklad vykreslený kódem PDF z appky, stejné smyšlené údaje jako výše. Návrh textu – nutná lidská kontrola.
    {
      t: 'figure',
      src: '/screenshots/faktury/faktura-platce-popisky.webp',
      width: 1588,
      height: 1602,
      alt: 'Vyplněná faktura – daňový doklad č. 2026/043 s očíslovanými údaji: dodavatel Jana Nováková s DIČ, odběratel Pixel s.r.o., DUZP 1. 10. 2026, dvě položky se sazbou 21 %, základ 24 850 Kč, DPH 5 218,50 Kč a k úhradě 30 068,50 Kč',
      caption: 'Stejný doklad 2026/043 vystavený ve Fakturu, s očíslovanými údaji.',
    },
    {
      t: 'p',
      text: 'Co znamenají čísla 1 až 13 a které údaje jsou povinné jen podle zákona o DPH, vysvětluje tabulka v článku [náležitosti faktury](/blog/nalezitosti-faktury#co-navic-musi-mit-platce-dph).',
    },
    {
      t: 'p',
      text: 'Stejná čísla jsou ve staženém PDF a ve šabloně v Excelu. Před odesláním vlastního dokladu všechna ukázková pole přepiš. Povinné údaje daňového dokladu stanoví § 29 zákona č. 235/2004 Sb., o DPH ([e-sbírka, zákon č. 235/2004 Sb.](https://www.e-sbirka.cz/sb/2004/235)). Podrobný výčet je v článku [náležitosti faktury](/blog/nalezitosti-faktury).',
    },
    {
      t: 'p',
      text: 'Když potřebuješ fakturu opravit nebo stornovat celou, nevystavuj ji znovu se stejným číslem. Postup je v článku [opravný daňový doklad a storno](/blog/opravny-danovy-doklad-dobropis). Pravidla pro číselnou řadu jsou v článku [číslování faktur](/blog/cislovani-faktur).',
    },
    { t: 'h2', text: 'Vzor zálohové faktury' },
    {
      t: 'p',
      text: 'Zálohová faktura je výzva k platbě předem a daňovým dokladem není. Plátce DPH proto po přijetí zálohy vystavuje ještě daňový doklad k přijaté platbě. [Vzor zálohové faktury ke stažení](/blog/zalohova-faktura-nebo-danovy-doklad) a rozdíl oproti daňovému dokladu je v samostatném článku.',
    },
    {
      t: 'figure',
      src: '/blog/vzory/zalohova-faktura.webp',
      width: 1400,
      height: 1589,
      alt: 'Vzor zálohové faktury: nadpis Zálohová faktura, záloha na zakázku, částka k úhradě, QR platba a poznámka o odečtení zálohy na konečné faktuře',
      caption: 'Vzor zálohové faktury.',
      pdf: '/blog/vzory/vzor-zalohova-faktura.pdf',
    },
    { t: 'h2', text: 'Vzor v appce, nejen ke stažení' },
    {
      t: 'p',
      text: 'Když nechceš stahovat šablonu, [vystav fakturu online zdarma](/faktura-online-zdarma) ve [formuláři faktura online](/faktura-online-zdarma). Vyplníš dodavatele, odběratele a položky a stáhneš PDF; s vyplněným IBANem i s QR platbou.',
    },
    // Skutečné snímky z appky, smyšlené údaje. Návrh popisků – nutná lidská kontrola.
    {
      t: 'figure',
      src: '/screenshots/faktura-online-zdarma/krok-1-udaje.webp',
      width: 1600,
      height: 1545,
      alt: 'Formulář faktury online bez registrace: číslo faktury, datum vystavení a splatnosti, dodavatel Jana Nováková s IČO a IBAN, odběratel Kavárna U Lípy s.r.o. doplněný z ARESu',
      caption: 'Formulář bez registrace. Odběratele doplníš podle IČO z ARESu.',
    },
    {
      t: 'figure',
      src: '/screenshots/faktury/nova-faktura-platce-dph.webp',
      width: 1600,
      height: 509,
      alt: 'Nová faktura v účtu Fakturo: položky Redesign webu 18 000 Kč a Konzultace 5 hodin po 1 370 Kč se sazbou 21 %, vpravo souhrn se základem 24 850 Kč, DPH 5 218,50 Kč, celkem 30 068,50 Kč a QR platbou',
      caption: 'Doklad 2026/043 rozepsaný v účtu. Základ, DPH a QR platba se přepočítají při každé změně položky.',
    },
    { t: 'h2', text: 'Jak vzor faktury vyplnit' },
    {
      t: 'ol',
      items: [
        'Nahoru napiš své jméno nebo obchodní firmu, adresu a IČO. Plátce DPH přidá DIČ.',
        'Doplň odběratele: název, adresu, IČO a DIČ, pokud ho má.',
        'Přiděl faktuře číslo, které navazuje na předchozí, třeba 20260001, 20260002 a dál. Víc v článku [číslování faktur](/blog/cislovani-faktur).',
        'Vyplň datum vystavení a splatnosti. Plátce DPH přidá [DUZP](/blog/duzp-datum-zdanitelneho-plneni).',
        'Rozepiš položky: co fakturuješ, kolik kusů nebo hodin a za kolik.',
        'Sečti částku k úhradě a uveď číslo účtu a variabilní symbol, obvykle stejný jako číslo faktury.',
      ],
    },
    { t: 'h2', text: 'PDF, Word nebo Excel: jaký formát vybrat' },
    {
      t: 'ul',
      items: [
        'PDF je vyplněný vzor pro kontrolu vzhledu a údajů. Vlastní PDF se svými údaji vytvoříš v [online generátoru](/faktura-online-zdarma).',
        'Word se hodí, když chceš upravovat text a rozvržení. Částky a jejich součet počítáš ručně. Před odesláním je zkontroluj, nejčastější chybou je součet, který nesedí s položkami. Pomoct může [kalkulačka DPH](/kalkulacka-dph).',
        'Excel využij pro položky a součty. U plátce šablona počítá také DPH; po změnách zkontroluj, že vzorce zahrnují všechny položky. Splatnost v excelové šabloně běžné faktury se z data vystavení dopočítá na 14 dní, můžeš ji přepsat.',
      ],
    },
    { t: 'h2', text: 'Jak šablonu vyplnit a uložit do PDF' },
    {
      t: 'ol',
      items: [
        'Přepiš ukázkové údaje dodavatele a odběratele. Název a adresu firmy najdeš podle IČO v registru ARES.',
        'Dej faktuře číslo, které navazuje na předchozí, a stejné číslo použij jako variabilní symbol.',
        'Vyplň datum vystavení a splatnosti. Plátce DPH přidá DUZP a u položek sazbu DPH.',
        'Zapiš položky. V Excelu se součty spočítají samy, ve Wordu je spočítej a přepiš.',
        'Ulož soubor jako PDF: v Excelu a Wordu přes Soubor → Uložit jako → PDF, v Google Dokumentech přes Soubor → Stáhnout → Dokument PDF, v LibreOffice přes Exportovat jako PDF.',
      ],
    },
    {
      t: 'p',
      text: 'Klientovi posílej vždy PDF, ne soubor .xlsx nebo .docx. Postup pro šablony a časté chyby je v sekci [PDF, Word nebo Excel](#pdf-word-nebo-excel-jaky-format-vybrat).',
    },
    {
      t: 'p',
      text: 'Před odesláním nahraď všechny vzorové údaje vlastními a zkontroluj odběratele, číslo faktury, součet i účet. Číslo musí odpovídat tvé řadě, ne ukázce ve staženém souboru. [Jak šablonu vyplnit a uložit do PDF](#jak-sablonu-vyplnit-a-ulozit-do-pdf) je popsáno výše. V generátoru číslo také zkontroluj podle své řady; v přihlášeném účtu se přiděluje automaticky.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Můžu vzory faktur používat zdarma?', a: 'Ano. Vzory ve Wordu, Excelu i vyplněné PDF z tohoto článku si můžeš stáhnout, upravit a používat pro vlastní faktury bez poplatku. Soubor ale nenahrazuje správné údaje: daňový doklad plátce musí splnit § 29 zákona o DPH, podnikatel na obchodní listině uvádí identifikační údaje podle § 435 občanského zákoníku. Pro zahraničí, přenesenou daňovou povinnost nebo osvobozené plnění samotný vzor nestačí.' },
        { q: 'Kde stáhnu vzor faktury ve Wordu nebo Excelu?', a: 'Šablony ve Wordu a Excelu i vyplněné PDF jsou ke stažení v tomto článku, zvlášť pro plátce DPH, neplátce a zálohovou fakturu. Excelová šablona sečte položky a u plátce spočítá rekapitulaci DPH podle sazeb. Word se hodí, když chceš text volně upravit. Když nechceš soubor vyplňovat ručně, otevři [generátor faktur](/faktura-online-zdarma), zadej údaje a stáhni PDF zdarma bez registrace.' },
        { q: 'Musí mít faktura razítko nebo podpis?', a: 'Razítko obecně povinné není a zákon o DPH podpis na daňovém dokladu nevyžaduje. U účetního dokladu může být nutný podpisový záznam podle § 11 zákona o účetnictví; nemusí být vytištěný přímo na zákaznickém PDF. Elektronickou fakturu můžeš poslat jako PDF, pokud s tím odběratel souhlasí. Povinné údaje jsou jinak stejné jako u papírového dokladu.' },
        { q: 'Jaký vzor faktury použít jako OSVČ bez DPH?', a: 'Použij vzor pro neplátce DPH. Nesmí na něm být vyčíslená daň, jinak bys ji mohl muset odvést. DIČ uvádět nemusíš; pokud ho uvedeš, nesmí z faktury vyplývat, že jsi plátce. Povinné jsou identifikační údaje podnikatele podle § 435 občanského zákoníku. Podrobnosti a další vzor jsou v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).' },
        { q: 'Jak vystavit fakturu podle vzoru online?', a: 'Otevři [generátor faktur](/faktura-online-zdarma), vyplň dodavatele a odběratele, podle IČO můžeš načíst údaje z ARESu a zkontrolovat je, přidej položky a stáhni PDF. Registrace ani karta k tomu nejsou potřeba. S vyplněným IBANem bude mít doklad i QR platbu. Číslo faktury zkontroluj podle své řady.' },
        { q: 'Co všechno musí faktura obsahovat?', a: 'Záleží na tom, jestli jsi plátce DPH. Podnikatel uvádí na obchodní listině jméno, adresu, IČO a údaj o zápisu podle § 435 občanského zákoníku. Plátce musí na daňovém dokladu splnit ještě § 29 zákona o DPH, včetně DIČ, základu, sazby, výše daně a DUZP. Splatnost, účet a variabilní symbol zákon obecně neukládá. Podrobný rozpis je v článku [náležitosti faktury](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury bez šablon',
      text: 'Ve Fakturu vyplníš klienta jednou a další faktury vystavíš na pár kliknutí. Fakturo hlídá splatnost a z nahraného výpisu navrhne [spárování plateb](/blog/parovani-plateb-z-bankovniho-vypisu) podle částky a měny. Automatické upomínky přidává tarif [Pro](/cenik). Začít můžeš [zdarma](/sign-up), s neomezeným počtem faktur pro až 5 klientů. Srovnání s jinými nástroji, včetně [alternativy k Fakturoidu](/blog/fakturacni-program-pro-osvc), je v článku o fakturačním programu.',
    },
  ],
}
