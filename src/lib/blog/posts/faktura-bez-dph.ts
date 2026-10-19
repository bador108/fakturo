import type { Post } from '../types'
import { VAT_WITHOUT_TAX } from '../sources'

export const fakturaBezDph: Post = {
  slug: 'faktura-bez-dph',
  title: 'Faktura bez DPH: kdy ji vystavit a co na ni napsat',
  seoTitle: 'Faktura bez DPH: pravidla, texty a vzor 2026 – Fakturo',
  description:
    'Kdy se vystavuje faktura bez DPH: neplátce, přenesená daňová povinnost, služby do zahraničí a plnění osvobozená od daně. Co přesně na fakturu napsat v každém případě.',
  category: 'DPH',
  published: '2026-10-13',
  updated: '2026-10-19',
  related: ['faktura-neplatce-dph', 'prenesena-danova-povinnost', 'faktura-do-zahranici'],
  sources: [VAT_WITHOUT_TAX],
  blocks: [
    {
      t: 'p',
      text: 'Faktura bez DPH může znamenat fakturu neplátce, přenesenou daňovou povinnost nebo osvobozené plnění. Nejde o jeden společný režim. Pokud jsi neplátce a fakturuješ běžné tuzemské plnění, vyzkoušej [generátor faktury bez DPH zdarma](/generator?neplatce=1). Pro ostatní situace si nejdřív ověř důvod neúčtování daně a potřebný text níže.',
    },
    { t: 'h2', text: 'Neplátce DPH' },
    {
      t: 'p',
      text: 'Neplátce DPH neúčtuje a na faktuře ji vyčíslit nesmí, jinak by ji mohl muset odvést. Stačí jedna cena a poznámka, že dodavatel není plátcem DPH. Zákon ji nevyžaduje, ale odběratel díky ní hned ví, proč DPH chybí. Vzor najdeš v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).',
    },
    { t: 'h2', text: 'Přenesená daňová povinnost' },
    {
      t: 'p',
      text: 'Plátce fakturuje bez DPH, když daň přizná odběratel. V Česku hlavně u stavebních a montážních prací mezi plátci, v EU u služeb pro firmy. Na faktuře musí být text „daň odvede zákazník“. Podrobně v článku [přenesená daňová povinnost](/blog/prenesena-danova-povinnost).',
    },
    { t: 'h2', text: 'Služby a zboží do zahraničí' },
    {
      t: 'p',
      text: 'Službu pro firmu v jiném státě EU fakturuje plátce bez české DPH v režimu reverse charge. U služeb pro firmy mimo EU je místo plnění v zahraničí a česká DPH se neúčtuje vůbec. Dodání zboží firmě v EU a vývoz mimo EU jsou od daně osvobozené. Celý postup popisuje článek [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    { t: 'h2', text: 'Plnění osvobozená od DPH' },
    {
      t: 'p',
      text: 'Některá plnění jsou od DPH osvobozená, i když je vystavuje plátce. Patří sem třeba nájem bytu, finanční a pojišťovací služby nebo zdravotní služby. Na faktuře je potřeba uvést, že jde o osvobozené plnění, nejlépe s odkazem na paragraf zákona o DPH.',
    },
    { t: 'h2', text: 'Co napsat na fakturu bez DPH' },
    {
      t: 'template',
      title: 'Texty na fakturu bez DPH',
      text: 'Neplátce DPH:\nDodavatel není plátcem DPH.\n\nPřenesená daňová povinnost (tuzemsko i EU):\nDaň odvede zákazník.\n\nSlužba pro firmu mimo EU:\nMísto plnění mimo tuzemsko, plnění nepodléhá české DPH.\n\nOsvobozené plnění:\nPlnění osvobozené od daně podle § … zákona č. 235/2004 Sb., o dani z přidané hodnoty.',
    },
    { t: 'h2', text: 'Cena bez DPH v nabídce' },
    {
      t: 'p',
      text: 'Firmám se ceny běžně uvádějí bez DPH, protože si daň odečtou. Spotřebitelům ale musíš uvádět cenu **včetně DPH**. Pokud jsi plátce a v nabídce píšeš cenu bez DPH, uveď to výslovně, ať nedojde ke sporu. Přepočet ti usnadní [kalkulačka DPH](/kalkulacka-dph).',
    },
    { t: 'h2', text: 'Nejčastější chyby' },
    {
      t: 'ul',
      items: [
        'Plátce vystaví fakturu bez DPH bez uvedení důvodu',
        'Neplátce na faktuře vyčíslí DPH „pro informaci“',
        'Reverse charge u odběratele, který není plátcem nebo nemá platné DIČ',
        'Chybí text „daň odvede zákazník“',
        'Cena pro spotřebitele uvedená bez DPH',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Kdy se vystavuje faktura bez DPH?', a: 'Když je dodavatel neplátce, při přenesené daňové povinnosti, u služeb a zboží do zahraničí a u plnění osvobozených od daně, jako je nájem bytu.' },
        { q: 'Co napsat na fakturu, když nejsem plátce DPH?', a: 'Stačí poznámka „Dodavatel není plátcem DPH“. Zákon ji nevyžaduje, ale odběratel díky ní ví, proč na faktuře DPH není.' },
        { q: 'Může plátce DPH vystavit fakturu bez DPH?', a: 'Ano, ale jen z konkrétního důvodu: přenesená daňová povinnost, plnění do zahraničí nebo osvobozené plnění. Důvod musí být z faktury zřejmý.' },
        { q: 'Musí neplátce uvádět „bez DPH“ u ceny?', a: 'Nemusí. Neplátce uvádí jen jednu cenu. Poznámka o tom, že není plátce, ale předejde dotazům.' },
        { q: 'Jak spočítat cenu bez DPH?', a: 'Cenu s DPH vyděl číslem 1,21 při sazbě 21 %, nebo 1,12 při sazbě 12 %. Nebo použij [kalkulačku DPH](/kalkulacka-dph).' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktura bez DPH ve Fakturu',
      text: 'U faktury přepneš, jestli jsi plátce DPH, nebo zaškrtneš přenesenou daňovou povinnost. Správný text se na faktuře objeví sám. Jednorázovou fakturu bez DPH vystavíš i v [generátoru pro neplátce](/generator?neplatce=1).',
    },
  ],
}
