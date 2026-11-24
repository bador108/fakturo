import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE } from '../sources'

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
  updated: '2026-11-16',
  related: ['faktura-neplatce-dph', 'faktura-bez-dph', 'faktura-excel-word', 'nalezitosti-faktury'],
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE],
  blocks: [
    // Rozšíření od Fakturo SEO (GSC 24. 11. 2026, body 1 a 9): vlož schválený text do existujících bloků.
    // Posílit šablony PDF/Word/Excel v perexu (první odstavec + description). Typový vzor „faktura plátce DPH“
    // už má sekci, soubory i obrázek níže — nerozdělovat na novou URL, jen doplnit schválený text/soubor.
    {
      t: 'p',
      text: 'Vyber vzor podle toho, zda vystavuješ fakturu jako plátce DPH, neplátce nebo žádáš o zálohu. Word a Excel slouží k úpravě, v PDF najdeš vyplněnou ukázku. Hotové PDF z vlastních údajů můžeš vytvořit rovnou v [generátoru faktur bez registrace](/faktura-online-zdarma). Kdy stačí jednorázové PDF a kdy se hodí účet, shrnuje stránka [faktura online zdarma](/faktura-online-zdarma).',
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
    { t: 'h2', text: 'Vzor faktury pro plátce DPH' }, // sem rozšíření vzoru pro plátce DPH (ANALYZA.md bod 9)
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
    { t: 'h2', text: 'Vzor zálohové faktury' },
    {
      t: 'p',
      text: 'Zálohová faktura je výzva k platbě předem a daňovým dokladem není. Plátce DPH proto po přijetí zálohy vystavuje ještě daňový doklad k přijaté platbě. Rozdíl vysvětluje článek [zálohová faktura a daňový doklad](/blog/zalohova-faktura-nebo-danovy-doklad).',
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
      text: 'Klientovi posílej vždy PDF, ne soubor .xlsx nebo .docx. Podrobný postup pro šablony, včetně častých chyb, je také v článku [faktura v Excelu a Wordu](/blog/vzor-faktury).',
    },
    {
      t: 'p',
      text: 'Před odesláním nahraď všechny vzorové údaje vlastními a zkontroluj odběratele, číslo faktury, součet i účet. Číslo musí odpovídat tvé řadě, ne ukázce ve staženém souboru. Postup úpravy a uložení do PDF popisuje článek [faktura v Excelu a Wordu](/blog/vzor-faktury). V generátoru číslo také zkontroluj podle své řady; v přihlášeném účtu se přiděluje automaticky.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Můžu vzory faktur používat zdarma?', a: 'Ano. Stáhni si je, uprav a používej, jak potřebuješ.' },
        { q: 'Kde stáhnu vzor faktury ve Wordu nebo Excelu?', a: 'Nahoře v tomto článku. Excelová šablona sama sečte položky a u plátce DPH spočítá rekapitulaci DPH podle sazeb.' },
        { q: 'Musí mít faktura razítko nebo podpis?', a: 'Razítko obecně povinné není a zákon o DPH podpis na daňovém dokladu nevyžaduje. U účetního dokladu může být nutný podpisový záznam podle § 11 zákona o účetnictví, který nemusí být na zákaznickém PDF.' },
        { q: 'Jaký vzor faktury použít jako OSVČ bez DPH?', a: 'Vzor pro neplátce DPH. Nesmí na něm být vyčíslená DPH, jinak bys ji mohl muset odvést. Víc v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).' },
        { q: 'Jak vystavit fakturu podle vzoru online?', a: 'Otevři [generátor faktur](/faktura-online-zdarma), vyplň IČO dodavatele a odběratele, přidej položky a stáhni PDF. Bez registrace a zdarma.' },
        { q: 'Co všechno musí faktura obsahovat?', a: 'Povinné údaje pro plátce i neplátce shrnuje článek [náležitosti faktury](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury bez šablon',
      text: 'Ve Fakturu vyplníš klienta jednou a další faktury vystavíš na pár kliknutí. Fakturo hlídá splatnost a z nahraného výpisu navrhne spárování plateb podle částky a měny. Automatické upomínky přidává tarif [Pro](/cenik). Začít můžeš [zdarma](/sign-up), s neomezeným počtem faktur pro až 5 klientů.',
    },
  ],
}
