import type { Post } from '../types'

export const proformaFaktura: Post = {
  slug: 'proforma-faktura',
  title: 'Proforma faktura a kdy ji použít',
  seoTitle: 'Proforma faktura: co to je, vzor a rozdíl oproti zálohové faktuře – Fakturo',
  description:
    'Co je proforma faktura, čím se liší od zálohové faktury a daňového dokladu, jestli se z ní platí DPH a jak ji vystavit online zdarma.',
  answer:
    'Proforma faktura je výzva k platbě, která není daňovým dokladem; zákon ji nedefinuje. V Česku se jí nejčastěji myslí zálohová faktura, v mezinárodním obchodě předběžná faktura pro celníky nebo banku. DPH ani příjem z ní nevzniká, to přichází až s přijetím platby nebo s konečnou fakturou.',
  category: 'Základy fakturace',
  published: '2026-10-13',
  related: ['zalohova-faktura-nebo-danovy-doklad', 'cenova-nabidka-vzor', 'vzor-faktury'],
  blocks: [
    {
      t: 'p',
      text: 'Proforma faktura je **výzva k platbě, která není daňovým dokladem**. Zákon ji nijak nedefinuje, a proto se pod tímhle názvem v praxi skrývají dvě různé věci. V Česku nejčastěji zálohová faktura, v mezinárodním obchodě předběžná faktura pro celníky nebo banku.',
    },
    { t: 'h2', text: 'Proforma jako zálohová faktura' },
    {
      t: 'p',
      text: 'Když česká firma nebo živnostník mluví o proformě, myslí tím skoro vždy **zálohovou fakturu**. Klient podle ní zaplatí předem a ty teprve potom dodáš. Proforma nezakládá povinnost přiznat DPH ani příjem, to přichází až s platbou a s konečnou fakturou. Postup krok za krokem popisuje článek [zálohová faktura a daňový doklad](/blog/zalohova-faktura-nebo-danovy-doklad).',
    },
    { t: 'h2', text: 'Proforma v mezinárodním obchodě' },
    {
      t: 'p',
      text: 'Při vývozu zboží mimo EU se proforma faktura používá jako předběžný doklad. Odběratel podle ní vyřizuje dovozní povolení nebo akreditiv a celníci z ní vidí hodnotu zásilky, třeba u vzorků zdarma. Platba podle ní proběhnout nemusí.',
    },
    { t: 'h2', text: 'Proforma oproti zálohové faktuře a nabídce' },
    {
      t: 'ul',
      items: [
        '**Cenová nabídka** – navrhuje cenu a podmínky, nic nevyžaduje zaplatit. Vzor najdeš v článku [cenová nabídka](/blog/cenova-nabidka-vzor)',
        '**Proforma nebo zálohová faktura** – žádá o zaplacení předem, ale není daňový doklad',
        '**Faktura (daňový doklad)** – vystavuje se po dodání nebo po přijetí platby a zakládá povinnost přiznat DPH a příjem',
      ],
    },
    { t: 'h2', text: 'Co na proformu napsat' },
    {
      t: 'ul',
      items: [
        'Výrazný nadpis „Proforma faktura“ nebo „Zálohová faktura“ a poznámku, že nejde o daňový doklad',
        'Údaje o dodavateli a odběrateli s IČO',
        'Číslo z vlastní řady, ideálně oddělené od faktur, viz [číslování faktur](/blog/cislovani-faktur)',
        'Popis zakázky, částku a splatnost',
        'Číslo účtu, variabilní symbol a QR platbu',
      ],
    },
    {
      t: 'p',
      text: 'DUZP na proformu nepatří. DPH na ní plátce může uvést pro informaci, ale z proformy se neodvádí.',
    },
    { t: 'h2', text: 'Co následuje po zaplacení' },
    {
      t: 'ol',
      items: [
        '**Plátce DPH** vystaví do 15 dnů od přijetí platby daňový doklad k přijaté platbě a přizná z něj DPH.',
        'Po dodání vystaví konečnou fakturu a zaplacenou zálohu na ní odečte.',
        '**Neplátce** vystaví po dodání konečnou fakturu se zápočtem zálohy, nebo potvrzení o přijaté platbě.',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Je proforma faktura daňový doklad?', a: 'Ne. Proforma je jen výzva k platbě. DPH ani příjem z ní nevzniká, to přichází až s přijetím platby nebo s konečnou fakturou.' },
        { q: 'Jaký je rozdíl mezi proformou a zálohovou fakturou?', a: 'V Česku žádný, oba názvy se používají pro výzvu k zaplacení zálohy. V mezinárodním obchodě je proforma i předběžný doklad pro celníky, podle kterého se platit nemusí.' },
        { q: 'Musí se proforma faktura zaplatit?', a: 'Povinnost zaplatit plyne ze smlouvy nebo objednávky, ne ze samotné proformy. Proforma jen říká, kolik a kam poslat.' },
        { q: 'Účtuje se proforma faktura?', a: 'Sama o sobě ne. Do evidence se dostane až přijatá platba a konečná faktura. U plátce DPH i daňový doklad k přijaté platbě.' },
        { q: 'Kde vystavím proformu zdarma?', a: 'V [generátoru zálohové faktury](/faktura-online-zdarma?typ=zalohova) bez registrace. Vyplníš údaje a stáhneš PDF s QR platbou.' },
      ],
    },
    {
      t: 'tip',
      title: 'Záloha i doklad k platbě ve Fakturu',
      text: 'Ve Fakturu vystavíš zálohovou fakturu stejně jako běžnou. Když ji klient zaplatí a jsi plátce DPH, Fakturo k ní jedním kliknutím vytvoří daňový doklad k přijaté platbě. [Začni zdarma](/sign-up).',
    },
  ],
}
