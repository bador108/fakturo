import type { Post } from '../types'

export const duzp: Post = {
  slug: 'duzp-datum-zdanitelneho-plneni',
  title: 'DUZP neboli datum uskutečnění zdanitelného plnění',
  seoTitle: 'DUZP: datum uskutečnění zdanitelného plnění a jak ho určit – Fakturo',
  description:
    'Co znamená DUZP na faktuře, čím se liší od data vystavení a splatnosti, jak ho určit u zboží, služeb, záloh a měsíčních paušálů a jestli ho musí uvádět neplátce DPH.',
  answer:
    'DUZP je datum uskutečnění zdanitelného plnění, tedy den dodání zboží nebo poskytnutí služby. Podle něj plátce DPH zařadí daň do správného zdaňovacího období. S datem vystavení se nemusí shodovat; plátce musí daňový doklad vystavit do 15 dnů od DUZP nebo od přijetí platby.',
  category: 'DPH',
  published: '2026-10-13',
  related: ['nalezitosti-faktury', 'zalohova-faktura-nebo-danovy-doklad', 'kdy-se-stat-platcem-dph'],
  blocks: [
    {
      t: 'p',
      text: 'DUZP je zkratka pro **datum uskutečnění zdanitelného plnění**. Je to den, kdy jsi zboží dodal nebo službu poskytl. Pro plátce DPH je to jeden z nejdůležitějších údajů na faktuře, protože podle něj se DPH přizná za správný měsíc nebo čtvrtletí.',
    },
    { t: 'h2', text: 'Tři data na faktuře' },
    {
      t: 'ul',
      items: [
        '**Datum vystavení** – kdy jsi fakturu vystavil',
        '**DUZP** – kdy se plnění uskutečnilo. Rozhoduje o tom, do kterého období DPH patří',
        '**Datum splatnosti** – do kdy má klient zaplatit, viz [splatnost faktury](/blog/splatnost-faktury)',
      ],
    },
    {
      t: 'p',
      text: 'Často jsou datum vystavení a DUZP stejné, protože fakturu vystavíš v den dodání. Nemusí to tak ale být.',
    },
    { t: 'h2', text: 'Jak DUZP určit' },
    {
      t: 'ul',
      items: [
        '**Zboží** – den, kdy jsi zboží předal nebo dodal odběrateli',
        '**Služba** – den, kdy jsi službu poskytl, nebo den vystavení faktury, podle toho, co nastalo dřív',
        '**Měsíční paušál, hosting, správa nebo nájem** – obvykle poslední den měsíce, za který fakturuješ. Dlouhodobou službu musíš zdanit aspoň jednou za 12 měsíců',
        '**Záloha u plátce** – povinnost přiznat DPH vzniká dnem přijetí platby, k ní se vystavuje daňový doklad k přijaté platbě. Podrobně v článku [zálohová faktura](/blog/zalohova-faktura-nebo-danovy-doklad)',
      ],
    },
    { t: 'h2', text: 'Příklady' },
    {
      t: 'ul',
      items: [
        'Web dodáš 28. září a fakturu vystavíš 2. října. DUZP je **28. září** a DPH patří do září.',
        'Fakturu za službu vystavíš předem 20. září a práci dokončíš 28. září. DUZP je **20. září**, protože faktura byla dřív.',
        'Fakturuješ správu sítí za říjen. DUZP je **31. října**.',
        'Klient ti 5. října pošle zálohu na zakázku. Jako plátce přiznáš DPH ze zálohy k **5. říjnu**.',
      ],
    },
    { t: 'h2', text: 'Do kdy vystavit fakturu' },
    {
      t: 'p',
      text: 'Plátce musí daňový doklad vystavit **do 15 dnů** od DUZP nebo od přijetí platby. U služeb pro firmy v jiném státě EU je lhůta do 15. dne následujícího měsíce, viz [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    { t: 'h2', text: 'Musí DUZP uvádět neplátce?' },
    {
      t: 'p',
      text: 'Ne. DUZP je údaj daňového dokladu plátce DPH. Neplátce ho uvést může, třeba jako datum dodání, ale nemusí. Víc v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Co znamená DUZP?', a: 'Datum uskutečnění zdanitelného plnění, tedy den dodání zboží nebo poskytnutí služby. Podle něj plátce DPH zařadí daň do správného zdaňovacího období.' },
        { q: 'Musí být DUZP stejné jako datum vystavení?', a: 'Nemusí. Když fakturu vystavíš až po dodání, je DUZP dřív než datum vystavení. U služeb platí dřívější z obou dat.' },
        { q: 'Musí neplátce DPH uvádět DUZP?', a: 'Ne. Je to povinný údaj jen na daňovém dokladu plátce DPH.' },
        { q: 'Jaké DUZP dát na měsíční fakturu?', a: 'Obvykle poslední den měsíce, za který službu fakturuješ, například 31. října za říjen.' },
        { q: 'Do kdy musím vystavit fakturu od DUZP?', a: 'Plátce DPH do 15 dnů. U služeb pro firmy v jiném státě EU do 15. dne měsíce následujícího po poskytnutí služby.' },
      ],
    },
    {
      t: 'tip',
      title: 'DUZP ve Fakturu',
      text: 'Formulář faktury vyplní DUZP podle dne vystavení a ty ho změníš jedním kliknutím. U faktur v cizí měně se podle DUZP načte i kurz ČNB pro přepočet DPH. [Založ si účet zdarma](/sign-up) a vyzkoušej to.',
    },
  ],
}
