import type { Post } from '../types'

export const vzorFaktury: Post = {
  slug: 'vzor-faktury',
  title: 'Vzor faktury ke stažení zdarma',
  seoTitle: 'Vzor faktury 2026 ke stažení zdarma (PDF): plátce, neplátce i zálohová – Fakturo',
  description:
    'Tři vzory faktur v PDF ke stažení zdarma: faktura neplátce DPH, faktura plátce DPH a zálohová faktura. Jak vzor vyplnit, nebo fakturu vystavit online bez registrace.',
  category: 'Základy fakturace',
  published: '2026-10-12',
  updated: '2026-10-13',
  related: ['nalezitosti-faktury', 'jak-vystavit-fakturu', 'faktura-neplatce-dph'],
  blocks: [
    {
      t: 'p',
      text: 'Hledáš vzor faktury, podle kterého vystavíš vlastní? Níže jsou tři doklady, které OSVČ potřebuje nejčastěji. Každý si stáhneš v PDF a vidíš na něm, kam patří který údaj. Rychlejší než přepisovat vzor je vyplnit [generátor faktur](/generator), který z tvých údajů rovnou udělá hotové PDF.',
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
        'Přiděl fakturě číslo, které navazuje na předchozí, třeba 20260001, 20260002 a dál. Víc v článku [číslování faktur](/blog/cislovani-faktur).',
        'Vyplň datum vystavení a splatnosti. Plátce DPH přidá [DUZP](/blog/duzp-datum-zdanitelneho-plneni).',
        'Rozepiš položky: co fakturuješ, kolik kusů nebo hodin a za kolik.',
        'Sečti částku k úhradě a uveď číslo účtu a variabilní symbol, obvykle stejný jako číslo faktury.',
      ],
    },
    { t: 'h2', text: 'Vzor ve Wordu nebo Excelu' },
    {
      t: 'p',
      text: 'Šablona ve Wordu nebo Excelu funguje, jen všechno hlídáš sám. Nejčastěji se v ní objeví součet, který nesedí s položkami, číslo faktury, které už jednou bylo, nebo stará adresa klienta zkopírovaná z minulé faktury. Online nástroj dopočítá součty i DPH, načte údaje firmy z ARESu podle IČO a čísla přiděluje sám.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Můžu vzory faktur používat zdarma?', a: 'Ano. Stáhni si je, uprav a používej, jak potřebuješ.' },
        { q: 'Musí mít faktura razítko nebo podpis?', a: 'Ne. Zákon razítko ani podpis nevyžaduje. Faktura poslaná e-mailem v PDF je plnohodnotná.' },
        { q: 'Jaký vzor faktury použít jako OSVČ bez DPH?', a: 'Vzor pro neplátce DPH. Nesmí na něm být vyčíslená DPH, jinak bys ji mohl muset odvést. Víc v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).' },
        { q: 'Jak vystavit fakturu podle vzoru online?', a: 'Otevři [generátor faktur](/generator), vyplň IČO dodavatele a odběratele, přidej položky a stáhni PDF. Bez registrace a zdarma.' },
        { q: 'Co všechno musí faktura obsahovat?', a: 'Povinné údaje pro plátce i neplátce shrnuje článek [náležitosti faktury](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury bez šablon',
      text: 'Ve Fakturu vyplníš klienta jednou a další faktury vystavíš na pár kliknutí. Fakturo hlídá splatnost, posílá upomínky a páruje platby. Začít můžeš [zdarma](/sign-up), s neomezeným počtem faktur pro až 5 klientů.',
    },
  ],
}
