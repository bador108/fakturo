import type { Post } from '../types'

export const coJeFaktura: Post = {
  slug: 'co-je-faktura',
  title: 'Co je faktura a jaké jsou její druhy',
  seoTitle: 'Faktura: co to je, co musí obsahovat a jak ji vystavit online – Fakturo',
  description:
    'Co je faktura, kdo ji vystavuje, jaké jsou druhy faktur a co na ní musí být. Přehled pro OSVČ a malé firmy s odkazy na vzory faktur a návody.',
  category: 'Základy fakturace',
  published: '2026-10-13',
  related: ['nalezitosti-faktury', 'jak-vystavit-fakturu', 'vzor-faktury'],
  blocks: [
    {
      t: 'p',
      text: '**Faktura** je doklad, kterým dodavatel vyúčtuje odběrateli dodané zboží nebo službu a vyzve ho k zaplacení. Pro odběratele je to podklad k platbě a do účetnictví. Když fakturu vystaví plátce DPH, je zároveň **daňovým dokladem**, podle kterého si odběratel může odečíst DPH.',
    },
    { t: 'h2', text: 'Kdo fakturu vystavuje' },
    {
      t: 'p',
      text: 'Fakturu vystavuje ten, kdo v rámci podnikání prodává zboží nebo služby, nejčastěji OSVČ nebo firma. Fakturovat můžeš jako plátce i neplátce DPH, liší se jen to, co na faktuře musí být. Odběratelem bývá jiný podnikatel, ale fakturu můžeš vystavit i soukromé osobě, viz [faktura pro fyzickou osobu](/blog/faktura-fyzicke-osobe).',
    },
    { t: 'h2', text: 'Co musí být na faktuře' },
    {
      t: 'ul',
      items: [
        'Dodavatel a odběratel: jméno nebo název, adresa a IČO',
        'Jedinečné [číslo faktury](/blog/cislovani-faktur)',
        'Datum vystavení a [datum splatnosti](/blog/splatnost-faktury)',
        'Co fakturuješ, v jakém množství a za kolik',
        'Částka k úhradě, číslo účtu a [variabilní symbol](/blog/variabilni-symbol)',
        'U plátce DPH navíc DIČ, [DUZP](/blog/duzp-datum-zdanitelneho-plneni) a rozpis DPH podle sazeb',
      ],
    },
    {
      t: 'p',
      text: 'Kompletní seznam i se vzory najdeš v článku [náležitosti faktury](/blog/nalezitosti-faktury).',
    },
    { t: 'h2', text: 'Druhy faktur' },
    {
      t: 'ul',
      items: [
        '**Běžná faktura** – vystavuje se po dodání. U plátce DPH je to [daňový doklad](/blog/danovy-doklad)',
        '**Zálohová faktura** neboli [proforma](/blog/zalohova-faktura-nebo-danovy-doklad#proforma-v-mezinarodnim-obchode) – výzva k zaplacení předem, daňovým dokladem není',
        '**Daňový doklad k přijaté platbě** – plátce DPH ho vystaví po přijetí zálohy, viz [zálohová faktura](/blog/zalohova-faktura-nebo-danovy-doklad)',
        '**Opravný daňový doklad a dobropis** – oprava nebo snížení částky na vystavené faktuře, viz [opravný doklad a dobropis](/blog/opravny-danovy-doklad-dobropis)',
        '**Zjednodušený daňový doklad** – účtenka do 10 000 Kč včetně DPH bez údajů o odběrateli',
        '**Faktura bez DPH** – od neplátce, při přenesené daňové povinnosti nebo do zahraničí, viz [faktura bez DPH](/blog/faktura-bez-dph)',
      ],
    },
    { t: 'h2', text: 'Vydaná a přijatá faktura' },
    {
      t: 'p',
      text: '**Vydaná faktura** je ta, kterou vystavíš ty svému klientovi. Je to tvůj příjem. **Přijatá faktura** je ta, kterou dostaneš od dodavatele, třeba za software nebo služby. Je to tvůj výdaj. Obě si eviduješ, OSVČ v daňové evidenci nebo účetnictví a plátce DPH navíc v evidenci pro DPH.',
    },
    { t: 'h2', text: 'Faktura nebo účtenka' },
    {
      t: 'p',
      text: 'Účtenku dostaneš v obchodě, když platíš hned na místě. Zákazník na ní obvykle uvedený není. Faktura se vystavuje konkrétnímu odběrateli a většinou se platí až později, převodem do data splatnosti. Firmy proto chtějí fakturu, ze které poznají, komu a za co platí.',
    },
    { t: 'h2', text: 'Jak fakturu vystavit' },
    {
      t: 'ul',
      items: [
        '**Šablona ve Wordu nebo Excelu** – stáhneš si [vzor faktury](/blog/vzor-faktury) a vyplníš ho ručně',
        '**Online generátor** – v [generátoru faktur](/faktura-online-zdarma) vyplníš údaje a stáhneš PDF zdarma a bez registrace',
        '**Fakturační program** – faktury se ukládají, čísla přidělují samy a hlídá se i splatnost, viz [jak vybrat fakturační program](/blog/fakturacni-program-pro-osvc)',
      ],
    },
    {
      t: 'p',
      text: 'Postup krok za krokem popisuje článek [jak vystavit fakturu](/blog/jak-vystavit-fakturu). Hotovou fakturu stačí poslat jako PDF e-mailem, viz [jak poslat fakturu e-mailem](/blog/jak-poslat-fakturu-emailem).',
    },
    { t: 'h2', text: 'Jak dlouho faktury uchovávat' },
    {
      t: 'p',
      text: 'Plátce DPH musí daňové doklady uchovávat 10 let od konce roku, ve kterém se plnění uskutečnilo. Neplátce je potřebuje aspoň po dobu, kdy může finanční úřad doměřit daň z příjmů. Nejjednodušší je uchovávat všechny vydané i přijaté faktury 10 let.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Co je faktura?', a: 'Doklad, kterým dodavatel vyúčtuje odběrateli zboží nebo službu a vyzve ho k zaplacení. U plátce DPH je faktura zároveň daňovým dokladem.' },
        { q: 'Kdo může vystavit fakturu?', a: 'Každý, kdo prodává zboží nebo služby v rámci podnikání, tedy OSVČ i firmy, plátci i neplátci DPH.' },
        { q: 'Je faktura daňový doklad?', a: 'Faktura plátce DPH ano. Faktura neplátce a zálohová faktura daňovým dokladem pro účely DPH nejsou.' },
        { q: 'Musí být faktura podepsaná nebo orazítkovaná?', a: 'Ne. Podpis ani razítko zákon nevyžaduje. Faktura v PDF poslaná e-mailem je plnohodnotná.' },
        { q: 'Jaký je rozdíl mezi fakturou a účtenkou?', a: 'Účtenka dokládá platbu na místě a zákazník na ní obvykle není. Faktura se vystavuje konkrétnímu odběrateli a obvykle se platí převodem do data splatnosti.' },
        { q: 'Jak vystavit fakturu online zdarma?', a: 'V [generátoru faktur](/faktura-online-zdarma) vyplníš dodavatele, odběratele a položky a stáhneš hotové PDF s QR platbou. Bez registrace.' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury online ve Fakturu',
      text: 'Ve Fakturu vystavíš PDF s QR platbou, doplníš firmu podle IČO z ARESu a sleduješ splatnost. Ve verzi zdarma vystavíš neomezeně faktur pro až 5 klientů. [Začni zdarma](/sign-up).',
    },
  ],
}
