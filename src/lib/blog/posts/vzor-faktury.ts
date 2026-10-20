import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE } from '../sources'

export const vzorFaktury: Post = {
  slug: 'vzor-faktury',
  title: 'Vzor faktury 2026: PDF, Word a Excel ke stažení',
  seoTitle: 'Vzor faktury 2026 zdarma: PDF, Word a Excel – Fakturo',
  description:
    'Vzory faktur zdarma v PDF, Wordu a Excelu: faktura neplátce DPH, plátce DPH a zálohová faktura. Jak vzor vyplnit, nebo fakturu vystavit online bez registrace.',
  category: 'Základy fakturace',
  published: '2026-10-12',
  updated: '2026-10-20',
  related: ['faktura-excel-word', 'nalezitosti-faktury', 'jak-vystavit-fakturu'],
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE],
  blocks: [
    {
      t: 'p',
      text: 'Hledáš vzor faktury, podle kterého vystavíš vlastní? Níže jsou doklady, které OSVČ potřebuje nejčastěji, v PDF i jako šablona ve Wordu a Excelu. Rychlejší než přepisovat vzor je vyplnit [generátor faktur](/generator), který z tvých údajů rovnou udělá hotové PDF.',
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
      ],
    },
    { t: 'h2', text: 'Vzor faktury pro neplátce DPH' },
    {
      t: 'p',
      text: 'Nejjednodušší varianta pro většinu začínajících živnostníků. Žádná DPH ani datum zdanitelného plnění, jen dodavatel, odběratel, položky, částka a platební údaje.',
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
    { t: 'h2', text: 'Vzor ve Wordu nebo Excelu' },
    {
      t: 'p',
      text: 'Šablona ve Wordu nebo Excelu funguje, jen všechno hlídáš sám. Excelová verze nahoře aspoň sama sečte položky a spočítá DPH, ve Wordu počítáš ručně. Nejčastěji se v šablonách objeví součet, který nesedí s položkami, číslo faktury, které už jednou bylo, nebo stará adresa klienta zkopírovaná z minulé faktury. Jak šablony vyplnit a uložit do PDF, popisuje článek [faktura v Excelu a Wordu](/blog/faktura-excel-word). [Online generátor faktur](/generator) dopočítá součty i DPH a umožní načíst údaje firmy z ARES podle IČO. Číslo v generátoru zkontroluj podle své řady. V přihlášeném účtu se čísla přidělují automaticky.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Můžu vzory faktur používat zdarma?', a: 'Ano. Stáhni si je, uprav a používej, jak potřebuješ.' },
        { q: 'Kde stáhnu vzor faktury ve Wordu nebo Excelu?', a: 'Nahoře v tomto článku. Excelová šablona sama sečte položky a u plátce DPH spočítá rekapitulaci DPH podle sazeb.' },
        { q: 'Musí mít faktura razítko nebo podpis?', a: 'Razítko obecně povinné není a zákon o DPH podpis na daňovém dokladu nevyžaduje. U účetního dokladu může být nutný podpisový záznam podle § 11 zákona o účetnictví, který nemusí být na zákaznickém PDF.' },
        { q: 'Jaký vzor faktury použít jako OSVČ bez DPH?', a: 'Vzor pro neplátce DPH. Nesmí na něm být vyčíslená DPH, jinak bys ji mohl muset odvést. Víc v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).' },
        { q: 'Jak vystavit fakturu podle vzoru online?', a: 'Otevři [generátor faktur](/generator), vyplň IČO dodavatele a odběratele, přidej položky a stáhni PDF. Bez registrace a zdarma.' },
        { q: 'Co všechno musí faktura obsahovat?', a: 'Povinné údaje pro plátce i neplátce shrnuje článek [náležitosti faktury](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury bez šablon',
      text: 'Ve Fakturu vyplníš klienta jednou a další faktury vystavíš na pár kliknutí. Fakturo hlídá splatnost a páruje platby. Automatické upomínky přidává tarif [Pro](/cenik). Začít můžeš [zdarma](/sign-up), s neomezeným počtem faktur pro až 5 klientů.',
    },
  ],
}
