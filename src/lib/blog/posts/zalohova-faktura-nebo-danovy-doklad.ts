import type { Post } from '../types'
import { VAT_ADVANCES } from '../sources'

export const zalohovaFaktura: Post = {
  slug: 'zalohova-faktura-nebo-danovy-doklad',
  title: 'Zálohová faktura: vzor a rozdíl oproti daňovému dokladu',
  seoTitle: 'Zálohová faktura: vzor PDF a vystavení zdarma – Fakturo',
  description:
    'Stáhni vzor zálohové faktury v PDF nebo ji vytvoř online zdarma bez registrace. Přehled rozdílu oproti daňovému dokladu a kroků po přijetí zálohy.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-10-19',
  related: ['proforma-faktura', 'nalezitosti-faktury', 'duzp-datum-zdanitelneho-plneni'],
  sources: [VAT_ADVANCES],
  blocks: [
    {
      t: 'p',
      text: 'Zálohová faktura je výzva k platbě předem, ne daňový doklad. Potřebuješ ji vystavit? Otevři [generátor zálohové faktury zdarma](/generator?typ=zalohova) nebo si stáhni [vzor v PDF](/blog/vzory/vzor-zalohova-faktura.pdf). Níže najdeš rozdíl mezi zálohou, dokladem k přijaté platbě a konečnou fakturou.',
    },
    { t: 'h2', text: 'Co je zálohová faktura' },
    {
      t: 'p',
      text: 'Zálohová faktura, které se říká také [proforma](/blog/proforma-faktura), je výzva k zaplacení zálohy před dodáním. **Není to daňový doklad** a sama o sobě nezakládá povinnost přiznat DPH ani příjem. Klient podle ní zaplatí, ty práci teprve uděláš. Proto na ní nebývá datum uskutečnění zdanitelného plnění.',
    },
    {
      t: 'figure',
      src: '/blog/vzory/zalohova-faktura.webp',
      width: 1400,
      height: 1589,
      alt: 'Vzor zálohové faktury: nadpis Zálohová faktura, číslo Z2026/007, záloha na redesign webu 10 000 Kč, QR platba a poznámka o odečtení zálohy na konečné faktuře',
      caption: 'Vzor zálohové faktury vystavené ve Fakturu.',
      pdf: '/blog/vzory/vzor-zalohova-faktura.pdf',
    },
    {
      t: 'p',
      text: 'Zálohovou fakturu si můžeš vystavit hned a zdarma v [generátoru zálohové faktury](/generator?typ=zalohova), bez registrace.',
    },
    { t: 'h2', text: 'Co je daňový doklad' },
    {
      t: 'p',
      text: '[Daňový doklad](/blog/danovy-doklad) je doklad podle zákona o DPH. Nejčastěji je to běžná faktura plátce DPH s náležitostmi, které popisuje článek [Náležitosti faktury](/blog/nalezitosti-faktury). Na jeho základě si odběratel, který je plátcem, uplatní odpočet DPH.',
    },
    { t: 'h2', text: 'Co dělat po přijetí zálohy jako plátce DPH' },
    {
      t: 'p',
      text: 'U běžného tuzemského zdanitelného plnění může plátci vzniknout povinnost přiznat daň už přijetím zálohy. Podle § 20a zákona o DPH záleží na tom, zda je budoucí plnění dostatečně určité. Je-li splněna povinnost vystavit doklad podle § 28, vystavíš daňový doklad k přijaté platbě zpravidla do **15 dnů**. Přeshraniční a osvobozená plnění mohou mít odlišný režim. Na konečné faktuře pak zohledníš přijatou zálohu a už přiznanou daň.',
    },
    { t: 'h2', text: 'Co dělat jako neplátce' },
    {
      t: 'p',
      text: 'Neplátce to má jednodušší. Po dodání vystaví normální fakturu na celou částku a zaplacenou zálohu na ní odečte. Zálohová faktura tak slouží hlavně jako pokyn k platbě.',
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'ol',
      items: [
        'Domluvíš zakázku za 30 000 Kč a vystavíš zálohovou fakturu na 10 000 Kč',
        'Klient zaplatí zálohu',
        'Práci dokončíš a vystavíš fakturu na 30 000 Kč',
        'Na faktuře odečteš zaplacenou zálohu 10 000 Kč, klient doplatí 20 000 Kč',
      ],
    },
    {
      t: 'p',
      text: 'Příklad ukazuje neplátce. U plátce zohledni DPH a podle podmínek § 20a a § 28 zákona o DPH také doklad k přijaté platbě.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Je zálohová faktura daňový doklad?', a: 'Ne. Je to jen výzva k platbě. Daňovým dokladem je až doklad k přijaté platbě (u plátce DPH) nebo konečná faktura.' },
        { q: 'Musí být na zálohové faktuře DPH?', a: 'Zálohová faktura je výzva k platbě, nikoli daňový doklad. Při přijetí zálohy plátce posoudí vznik povinnosti přiznat daň podle § 20a zákona o DPH. Záleží mimo jiné na dostatečné určitosti budoucího plnění.' },
        { q: 'Musí neplátce vystavit doklad k přijaté záloze?', a: 'Daňový doklad k přijaté platbě podle zákona o DPH běžný tuzemský neplátce nevystavuje. Přijatou zálohu ale musí zachytit ve své evidenci. Povinnost potvrdit přijetí platby nebo vystavit jiný doklad záleží na situaci a smlouvě.' },
        { q: 'Jak se záloha odečte na konečné faktuře?', a: 'Na konečnou fakturu napíšeš celou cenu a pod ni zaplacenou zálohu se záporným znaménkem. K úhradě pak zůstane jen rozdíl.' },
        { q: 'Kde vystavím zálohovou fakturu online zdarma?', a: 'V [generátoru faktur](/generator?typ=zalohova), kde zvolíš typ dokladu Zálohová faktura a stáhneš PDF bez registrace.' },
      ],
    },
    {
      t: 'tip',
      title: 'Typ dokladu ve Fakturu',
      text: 'Ve formuláři vybereš, jestli vystavuješ fakturu, zálohovou fakturu, opravný doklad nebo cenovou nabídku. Funkce jsou přehledně popsané [na stránce Funkce](/funkce).',
    },
  ],
}
