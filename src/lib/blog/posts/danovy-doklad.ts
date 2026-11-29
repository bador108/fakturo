import type { Post } from '../types'

export const danovyDoklad: Post = {
  slug: 'danovy-doklad',
  title: 'Daňový doklad a čím se liší od faktury',
  seoTitle: 'Daňový doklad: co to je, náležitosti a druhy – Fakturo',
  description:
    'Co je daňový doklad podle zákona o DPH, kdo ho vystavuje, jaké má náležitosti a lhůty a jaké jsou druhy: zjednodušený, souhrnný nebo daňový doklad k přijaté platbě.',
  answer:
    'Daňový doklad je doklad podle zákona o DPH, na jehož základě plátce přizná daň a odběratel si ji může odečíst. Faktura plátce DPH je daňovým dokladem, faktura neplátce nikoli. Neplátce daňové doklady nevystavuje.',
  category: 'DPH',
  published: '2026-10-13',
  updated: '2026-11-29',
  related: ['nalezitosti-faktury', 'duzp-datum-zdanitelneho-plneni', 'zalohova-faktura-nebo-danovy-doklad', 'faktura-mezi-platcem-a-neplatcem-dph'],
  blocks: [
    {
      t: 'p',
      text: 'Slovo faktura používáme v běžné řeči, daňový doklad je pojem ze zákona. Níže je rozdíl mezi fakturou a daňovým dokladem, kdo ho vystavuje, co musí obsahovat, do kdy ho vystavit, jaké má druhy a jak dlouho ho uchovávat.',
    },
    { t: 'h2', text: 'Faktura nebo daňový doklad' },
    {
      t: 'ul',
      items: [
        '**Faktura plátce DPH** – je daňovým dokladem, proto na ní bývá nadpis „Faktura – daňový doklad“',
        '**Faktura neplátce DPH** – daňovým dokladem pro účely DPH není, je to doklad pro daň z příjmů, viz [faktura pro neplátce DPH](/blog/faktura-neplatce-dph)',
        '**Zálohová faktura** – není daňový doklad, je to jen výzva k platbě, viz [zálohová faktura a proforma](/blog/zalohova-faktura-nebo-danovy-doklad)',
      ],
    },
    { t: 'h2', text: 'Kdo daňový doklad vystavuje' },
    {
      t: 'p',
      text: 'Plátce DPH, když dodá zboží nebo službu jinému podnikateli nebo právnické osobě, a také když přijme platbu předem. Neplátce daňové doklady nevystavuje. Kdy se OSVČ plátcem stává, popisuje článek [kdy se stát plátcem DPH](/blog/kdy-se-stat-platcem-dph). Když je odběratel neplátce, plátce daňový doklad s DPH vystavuje stejně; rozdíl je jen v tom, že si odběratel daň neodečte, viz [faktura mezi plátcem a neplátcem DPH](/blog/faktura-mezi-platcem-a-neplatcem-dph).',
    },
    { t: 'h2', text: 'Co musí daňový doklad obsahovat' },
    {
      t: 'ul',
      items: [
        'Označení dodavatele a odběratele a jejich DIČ',
        'Evidenční číslo dokladu',
        'Rozsah a předmět plnění',
        'Datum vystavení',
        'Datum uskutečnění zdanitelného plnění ([DUZP](/blog/duzp-datum-zdanitelneho-plneni)) nebo přijetí platby, pokud se liší od data vystavení',
        'Jednotkovou cenu bez DPH a případnou slevu',
        'Základ daně, sazbu DPH a výši daně v korunách, zvlášť pro každou sazbu',
      ],
    },
    {
      t: 'p',
      text: 'Vzory s vyznačenými údaji najdeš v článcích [náležitosti faktury](/blog/nalezitosti-faktury) a [vzor faktury](/blog/vzor-faktury).',
    },
    { t: 'h2', text: 'Do kdy daňový doklad vystavit' },
    {
      t: 'p',
      text: 'Do **15 dnů** od uskutečnění plnění nebo od přijetí platby. U služeb pro firmy v jiném státě EU do 15. dne měsíce následujícího po poskytnutí služby, viz [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    { t: 'h2', text: 'Druhy daňových dokladů' },
    {
      t: 'ul',
      items: [
        '**Běžný daňový doklad** – klasická faktura plátce DPH',
        '**Zjednodušený daňový doklad** – do 10 000 Kč včetně DPH. Nemusí na něm být údaje o odběrateli a stačí cena včetně DPH a sazba daně. Typicky účtenka z obchodu. Nedá se použít u faktur do jiných států EU ani při přenesené daňové povinnosti',
        '**Souhrnný daňový doklad** – jeden doklad na víc plnění pro stejného odběratele v rámci kalendářního měsíce',
        '**Daňový doklad k přijaté platbě** – po přijetí zálohy, viz [zálohová faktura](/blog/zalohova-faktura-nebo-danovy-doklad)',
        '**Opravný daňový doklad** – když se mění základ daně nebo výše DPH, viz [opravný doklad a dobropis](/blog/opravny-danovy-doklad-dobropis)',
        '**Splátkový nebo platební kalendář** – pro pravidelné platby, třeba nájem',
        '**Elektronický daňový doklad** – v PDF nebo ve strukturované podobě, viz [elektronická faktura](/blog/elektronicka-faktura-isdoc)',
      ],
    },
    { t: 'h2', text: 'Jak dlouho daňové doklady uchovávat' },
    {
      t: 'p',
      text: 'Plátce DPH musí daňové doklady uchovávat **10 let** od konce zdaňovacího období, ve kterém se plnění uskutečnilo. V elektronické podobě to stačí, pokud zůstanou čitelné a nezměněné.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Co je daňový doklad?', a: 'Doklad podle zákona o DPH, na jehož základě plátce přizná DPH a odběratel si ji může odečíst. Nejčastěji je to faktura plátce DPH.' },
        { q: 'Jaký je rozdíl mezi fakturou a daňovým dokladem?', a: 'Faktura je běžný název pro vyúčtování. Daňový doklad je pojem ze zákona o DPH. Faktura plátce DPH je daňovým dokladem, faktura neplátce a zálohová faktura nejsou.' },
        { q: 'Vystavuje neplátce DPH daňový doklad?', a: 'Ne. Neplátce vystavuje fakturu bez DPH, která slouží jako doklad pro daň z příjmů.' },
        { q: 'Do kdy musí plátce vystavit daňový doklad?', a: 'Do 15 dnů od uskutečnění plnění nebo od přijetí platby, podle toho, co nastane dřív.' },
        { q: 'Co je zjednodušený daňový doklad?', a: 'Doklad do 10 000 Kč včetně DPH, na kterém nemusí být odběratel a stačí cena včetně DPH a sazba daně. Typicky účtenka z obchodu.' },
      ],
    },
    {
      t: 'tip',
      title: 'Daňové doklady ve Fakturu',
      text: 'Fakturo vystaví daňový doklad se všemi náležitostmi, rozepíše DPH po sazbách, k zaplacené záloze vytvoří daňový doklad k přijaté platbě a vystavené doklady zamkne proti přepsání. [Začni zdarma](/sign-up).',
    },
  ],
}
