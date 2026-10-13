import type { Post } from '../types'

export const zalohovaFaktura: Post = {
  slug: 'zalohova-faktura-nebo-danovy-doklad',
  title: 'Zálohová faktura a rozdíl oproti daňovému dokladu',
  seoTitle: 'Zálohová faktura: vzor ke stažení a rozdíl oproti daňovému dokladu – Fakturo',
  description:
    'Co je zálohová faktura, čím se liší od daňového dokladu a co dělat po přijetí zálohy jako plátce i neplátce DPH. Se vzorem ke stažení a online generátorem zdarma.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-10-13',
  related: ['proforma-faktura', 'nalezitosti-faktury', 'duzp-datum-zdanitelneho-plneni'],
  blocks: [
    {
      t: 'p',
      text: 'Zálohová faktura a daňový doklad se pletou skoro všem. Vypadají podobně, ale mají jiný účel i jiné důsledky pro DPH. Rozdíl je důležitý hlavně pro plátce.',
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
      text: 'Plátce DPH odvádí daň už z přijaté zálohy, ne až po dodání. Za přijatou platbu proto musí do **15 dnů** vystavit daňový doklad k přijaté platbě. Teprve potom vystavuje závěrečnou fakturu za celé plnění, ve které se záloha odečte.',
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
      text: 'Pokud jsi plátce DPH, přibude mezi druhým a třetím krokem ještě daňový doklad k přijaté platbě.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Je zálohová faktura daňový doklad?', a: 'Ne. Je to jen výzva k platbě. Daňovým dokladem je až doklad k přijaté platbě (u plátce DPH) nebo konečná faktura.' },
        { q: 'Musí být na zálohové faktuře DPH?', a: 'Nemusí. Daň vzniká až přijetím platby, takže plátce ji řeší na daňovém dokladu k přijaté platbě. Na zálohové faktuře ji může uvést jen informativně.' },
        { q: 'Musí neplátce vystavit doklad k přijaté záloze?', a: 'Ne. Neplátce zálohu jen odečte na konečné faktuře. Doklad k přijaté platbě se týká plátců DPH.' },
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
