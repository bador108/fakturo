import type { Post } from '../types'
import { VAT_ADVANCES } from '../sources'

export const zalohovaFaktura: Post = {
  slug: 'zalohova-faktura-nebo-danovy-doklad',
  title: 'Zálohová faktura: vzor a rozdíl oproti daňovému dokladu',
  // Návrh title/description, varianta A (BRIEF-SEO-DEV.md bod 2.2). Varianta B je v náhledu pro majitele.
  seoTitle: 'Zálohová faktura vzor PDF ke stažení zdarma',
  description:
    'Stáhni vzor zálohové faktury v PDF, Wordu nebo Excelu. Po přijetí zálohy vystavíš daňový doklad k přijaté platbě. Online zdarma.',
  answer:
    'Zálohová faktura je výzva k platbě předem, nikoli daňový doklad, a sama o sobě nezakládá povinnost přiznat DPH ani příjem. V praxi se jí říká také proforma; zákon o DPH tyhle výzvy jako samostatný druh dokladu nevymezuje. Daňovým dokladem je až doklad k přijaté platbě u plátce DPH, nebo konečná faktura po dodání.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-11-30',
  related: ['cenova-nabidka-vzor', 'nalezitosti-faktury', 'duzp-datum-zdanitelneho-plneni'],
  sources: [VAT_ADVANCES],
  blocks: [
    {
      t: 'p',
      text: 'Zálohová faktura je výzva k platbě předem, ne daňový doklad. Potřebuješ ji vystavit? Otevři [generátor zálohové faktury zdarma](/faktura-online-zdarma?typ=zalohova) nebo si stáhni [vzor v PDF](/blog/vzory/vzor-zalohova-faktura.pdf). Níže najdeš rozdíl mezi zálohou, dokladem k přijaté platbě a konečnou fakturou.',
    },
    { t: 'h2', text: 'Co je zálohová faktura' },
    {
      t: 'p',
      text: 'Zálohová faktura, které se říká také [proforma](#proforma-v-mezinarodnim-obchode), je výzva k zaplacení zálohy před dodáním. **Není to daňový doklad** a sama o sobě nezakládá povinnost přiznat DPH ani příjem. Klient podle ní zaplatí, ty práci teprve uděláš. Proto na ní nebývá datum uskutečnění zdanitelného plnění.',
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
      t: 'downloads',
      title: 'Vzor zálohové faktury ke stažení',
      items: [
        { href: '/blog/vzory/vzor-zalohova-faktura.pdf', label: 'Vyplněný vzor zálohové faktury v PDF', format: 'PDF' },
        { href: '/blog/vzory/vzor-zalohova-faktura.xlsx', label: 'Šablona zálohové faktury v Excelu se součtem', format: 'Excel' },
        { href: '/blog/vzory/vzor-zalohova-faktura.docx', label: 'Upravitelná šablona zálohové faktury ve Wordu', format: 'Word' },
      ],
    },
    {
      t: 'p',
      text: 'Zálohovou fakturu si můžeš vystavit hned a zdarma v [generátoru zálohové faktury](/faktura-online-zdarma?typ=zalohova), bez registrace.',
    },
    { t: 'h2', text: 'Zálohová faktura, proforma a daňový doklad k přijaté platbě' },
    {
      t: 'table',
      caption: 'Rozdíl mezi výzvou k záloze a daňovým dokladem podle § 20a, § 28 a § 29 zákona o DPH. Přesné podmínky závisí na druhu plnění.',
      headers: ['', 'Zálohová faktura', 'Proforma', 'Daňový doklad k přijaté platbě'],
      rows: [
        ['Kdo ji typicky vystavuje', 'Plátce i neplátce, když chce platbu předem', 'Stejný typ dokladu jako zálohová faktura, často jen jiný název', 'Plátce DPH po přijetí zálohy, pokud vznikla povinnost přiznat daň'],
        ['Kdy', 'Před dodáním, jako výzva k platbě', 'Před dodáním, jako výzva k platbě', 'Po přijetí zálohy; je-li povinnost vystavit doklad podle § 28, zpravidla do 15 dnů'],
        ['Je to daňový doklad', 'Ne', 'Ne', 'Ano, při splnění podmínek zákona o DPH'],
        ['DPH', 'Sama o sobě nezakládá povinnost přiznat daň', 'Stejně jako zálohová faktura', 'Daň se přiznává z přijaté částky, pokud je budoucí plnění dostatečně určité (§ 20a)'],
        ['Lhůta 15 dnů', 'Neuplatní se jen proto, že jde o výzvu k platbě', 'Neuplatní se jen proto, že jde o výzvu k platbě', 'U běžného tuzemského plnění zpravidla do 15 dnů od vzniku povinnosti přiznat daň, podle § 28'],
      ],
    },
    { t: 'h2', text: 'Proforma v mezinárodním obchodě' },
    {
      t: 'p',
      text: 'Při vývozu zboží mimo EU se proforma faktura používá jako předběžný doklad. Odběratel podle ní vyřizuje dovozní povolení nebo akreditiv a celníci z ní vidí hodnotu zásilky, třeba u vzorků zdarma. Platba podle ní proběhnout nemusí.',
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
    // Skutečný snímek z appky Fakturo, smyšlené údaje. Návrh popisku – nutná lidská kontrola.
    {
      t: 'figure',
      src: '/screenshots/zalohova-faktura/zalohova-zaplacena-v-aplikaci.webp',
      width: 1600,
      height: 803,
      alt: 'Zaplacená zálohová faktura Z20260001 plátce DPH ve Fakturu: typ dokladu Zálohová faktura, prázdné DUZP, souhrn 20 000 Kč základ, DPH 21 % 4 200 Kč, celkem 24 200 Kč a tlačítko Doklad k přijaté platbě',
      caption: 'Zaplacená zálohová faktura plátce DPH. Tlačítko Doklad k přijaté platbě se objeví, až zálohu označíš jako zaplacenou.',
    },
    {
      t: 'figure',
      src: '/screenshots/zalohova-faktura/danovy-doklad-k-prijate-platbe.webp',
      width: 1588,
      height: 894,
      alt: 'Daňový doklad k přijaté platbě č. 2026/044 k zálohové faktuře Z20260001: vystaveno 20. 10. 2026, DUZP 16. 10. 2026 jako den připsání zálohy, dodavatel a odběratel s DIČ a položka Záloha 50 % za 20 000 Kč se sazbou 21 %',
      caption: 'Doklad k přijaté platbě vznikne ze zálohové faktury se stejnými položkami. DUZP uprav na den, kdy záloha přišla.',
    },

    {
      t: 'p',
      text: 'Neplátce to má jednodušší. Po dodání vystaví normální fakturu na celou částku a zaplacenou zálohu na ní odečte. Zálohová faktura tak slouží hlavně jako pokyn k platbě.',
    },
    { t: 'h2', text: 'Příklad se zálohou 50 %' },
    {
      t: 'p',
      text: 'Grafik, neplátce DPH, se se studiem dohodne na návrhu webu za **40 000 Kč**. Ve smlouvě je záloha **50 %**, tedy **20 000 Kč**, splatná do 14 dnů. 13. října 2026 vystaví zálohovou fakturu č. Z20260001, variabilní symbol je stejný jako číslo dokladu. Po připsání 20 000 Kč práci dokončí a vystaví běžnou fakturu na 40 000 Kč, ze které odečte zaplacenou zálohu. K úhradě zbývá **20 000 Kč**. Stejná čísla jsou ve Word a Excel šabloně výše. Jde o smyšlený příklad, ne o reálnou zakázku.',
    },
    {
      t: 'ol',
      items: [
        'Domluvíš zakázku za 40 000 Kč a vystavíš zálohovou fakturu na 20 000 Kč (50 %).',
        'Klient zaplatí zálohu.',
        'Práci dokončíš a vystavíš fakturu na celkových 40 000 Kč.',
        'Na faktuře odečteš zaplacenou zálohu 20 000 Kč, klient doplatí 20 000 Kč.',
      ],
    },
    {
      t: 'p',
      text: 'Příklad ukazuje neplátce. U plátce zohledni DPH a podle podmínek § 20a a § 28 zákona o DPH také doklad k přijaté platbě.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Je zálohová faktura daňový doklad?', a: 'Ne. Zálohová faktura je jen výzva k platbě, ne daňový doklad podle zákona o DPH. Z jejího vystavení nevzniká povinnost přiznat daň a odběratel z ní nemůže uplatnit odpočet. U plátce se situace mění přijetím zálohy, je-li budoucí plnění dostatečně určité, podle § 20a zákona o DPH. Tehdy se vystavuje daňový doklad k přijaté platbě, typicky do 15 dnů.' },
        { q: 'Jaký je rozdíl mezi zálohovou a proforma fakturou?', a: 'Zákon o DPH rozdíl mezi zálohovou a proforma fakturou neupravuje. Oba pojmy v praxi označují výzvu k platbě předem a samy o sobě nejsou daňovým dokladem. Někdo říká proforma výzvě na celou cenu a zálohové výzvě na část ceny, ale není to závazné pravidlo. Důležité je, co se stane po přijetí platby a jaký daňový doklad pak plátce vystaví.' },
        { q: 'Musí být na zálohové faktuře DPH?', a: 'Na zálohové faktuře, která je jen výzvou, se daň jako na daňovém dokladu neřeší. Povinnost přiznat DPH u plátce vzniká až přijetím zálohy, a to jen když je budoucí plnění dostatečně určité, podle § 20a zákona o DPH. Pak plátce posoudí vystavení daňového dokladu k přijaté platbě podle § 28. Neplátce daň z tuzemské zálohy tímto způsobem nepřiznává.' },
        { q: 'Musí neplátce vystavit doklad k přijaté záloze?', a: 'Daňový doklad k přijaté platbě podle zákona o DPH běžný tuzemský neplátce nevystavuje. Přijatou zálohu ale musí zachytit ve své evidenci, typicky v daňové evidenci. Zda má potvrdit přijetí platby jiným dokladem, záleží na smlouvě a situaci, ne na povinnosti z § 28 zákona o DPH. Konečnou fakturu vystaví po dodání práce nebo zboží.' },
        { q: 'Jak se záloha odečte na konečné faktuře?', a: 'Na konečnou fakturu napiš celou cenu za dodání a pod ni zaplacenou zálohu, typicky se záporným znaménkem, aby k úhradě zbyl jen rozdíl. U plátce DPH musí vyúčtování zohlednit daň už přiznanou z přijaté zálohy. Snímky v tomto článku ukazují, jak to vypadá ve Fakturu.' },
        { q: 'Kde vystavím zálohovou fakturu online zdarma?', a: 'V [generátoru faktur](/faktura-online-zdarma?typ=zalohova) zvolíš typ dokladu Zálohová faktura, vyplníš dodavatele, odběratele a položky a stáhneš PDF. Registrace ani karta k tomu nejsou potřeba. Zálohová faktura je jen výzva k platbě, ne daňový doklad. Po přijetí platby plátce posoudí vystavení daňového dokladu k přijaté platbě.' },
      ],
    },
    {
      t: 'tip',
      title: 'Typ dokladu ve Fakturu',
      text: 'Ve formuláři vybereš, jestli vystavuješ fakturu, zálohovou fakturu, opravný doklad nebo cenovou nabídku. Funkce jsou přehledně popsané [na stránce Funkce](/funkce). Zálohovou fakturu vystavíš i bez účtu v [generátoru faktur zdarma](/faktura-online-zdarma?typ=zalohova).',
    },
  ],
}
