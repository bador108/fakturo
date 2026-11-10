import type { Post } from '../types'
import { VAT_WITHOUT_TAX, CROSS_BORDER_VAT, VIES_CHECK } from '../sources'

export const fakturaBezDph: Post = {
  slug: 'faktura-bez-dph',
  title: 'Faktura bez DPH: kdy ji vystavit a co na ni napsat',
  seoTitle: 'Faktura bez DPH: kdy ji vystavit a co napsat – Fakturo',
  description:
    'Postupy pro neplátce DPH, reverse charge, zahraničí a osvobozená plnění. Vyber svou situaci a zjisti, jaký text na fakturu bez DPH patří.',
  category: 'DPH',
  published: '2026-10-13',
  updated: '2026-11-10',
  related: ['faktura-neplatce-dph', 'vzor-faktury', 'prenesena-danova-povinnost', 'faktura-do-zahranici'],
  sources: [VAT_WITHOUT_TAX, CROSS_BORDER_VAT, VIES_CHECK],
  blocks: [
    {
      t: 'p',
      text: 'Faktura bez DPH může znamenat fakturu neplátce, přenesenou daňovou povinnost nebo osvobozené plnění. Nejde o jeden společný režim. Pokud jsi neplátce a fakturuješ běžné tuzemské plnění, vyzkoušej [generátor faktury bez DPH zdarma](/generator?neplatce=1) nebo postup na stránce [jak vystavit fakturu online](/vystavit-fakturu-online). Pro ostatní situace si nejdřív ověř důvod neúčtování daně a potřebný text níže.',
    },
    { t: 'h2', text: 'Vyber postup podle své situace' },
    {
      t: 'ul',
      items: [
        'Jsi neplátce a vystavuješ běžnou tuzemskou fakturu: otevři [vzor a postup pro neplátce DPH](/blog/faktura-neplatce-dph).',
        'Řešíš přenesenou daňovou povinnost: ověř podmínky a znění dokladu v průvodci [reverse charge](/blog/prenesena-danova-povinnost).',
        'Fakturuješ zákazníkovi v jiném státě: začni postupem pro [fakturu do zahraničí](/blog/faktura-do-zahranici).',
        'Potřebuješ upravitelný soubor: [vzory faktur v PDF, Wordu a Excelu](/blog/vzor-faktury) jsou rozdělené podle typu dokladu. Výběr šablony sám neurčuje daňový režim.',
      ],
    },
    { t: 'h2', text: 'Neplátce DPH' },
    {
      t: 'p',
      text: 'Neplátce DPH neúčtuje a na faktuře ji vyčíslit nesmí, jinak by ji mohl muset odvést. Stačí jedna cena a poznámka, že dodavatel není plátcem DPH. Zákon ji nevyžaduje, ale odběratel díky ní hned ví, proč DPH chybí. Vzor najdeš v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).',
    },
    { t: 'h2', text: 'Přenesená daňová povinnost' },
    {
      t: 'p',
      text: 'Při přenesené daňové povinnosti přiznává daň odběratel. Tuzemský režim a přeshraniční služby mají odlišné podmínky; ne každá služba pro zahraniční firmu do tohoto režimu patří. Nejprve ověř druh plnění a postavení odběratele, potom použij odpovídající text „daň odvede zákazník“. Podrobně v článku [přenesená daňová povinnost](/blog/prenesena-danova-povinnost).',
    },
    { t: 'h2', text: 'Služby a zboží do zahraničí' },
    {
      t: 'p',
      text: 'U služby podle základního B2B pravidla je místo plnění u podnikatelského příjemce, případně jeho přijímající provozovny. Pokud je mimo Česko, českou DPH zpravidla neúčtuješ; v EU ji obvykle přizná zákazník. Některé služby mají vlastní pravidla. U zboží do EU a vývozu musíš splnit podmínky osvobození, nestačí zahraniční adresa zákazníka. Postup a výjimky vysvětluje [faktura do zahraničí](/blog/faktura-do-zahranici).',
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
      text: 'Neplátce DPH:\nDodavatel není plátcem DPH.\n\nPřenesená daňová povinnost (při splnění podmínek příslušného režimu):\nDaň odvede zákazník.\n\nSlužba s místem plnění mimo tuzemsko:\nMísto plnění mimo tuzemsko, plnění nepodléhá české DPH.\n\nOsvobozené plnění:\nPlnění osvobozené od daně podle § … zákona č. 235/2004 Sb., o dani z přidané hodnoty.',
    },
    {
      t: 'p',
      text: 'Použij text odpovídající svému případu, ne všechny varianty současně. Před odesláním zkontroluj důvod neúčtování DPH, údaje dodavatele a odběratele, součet položek a platební údaje. Pokud si nejsi jistý režimem, ověř ho před vystavením dokladu u účetní nebo daňového poradce.',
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
        'Použití reverse charge bez ověření jeho podmínek a postavení odběratele. Neplatný výsledek ve VIES vyžaduje došetření; může souviset i s nedokončenou registrací',
        'Chybí text „daň odvede zákazník“',
        'Cena pro spotřebitele uvedená bez DPH',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Kdy se vystavuje faktura bez DPH?', a: 'Například u běžné tuzemské faktury neplátce, při splnění podmínek reverse charge, u služby s místem plnění mimo Česko nebo u osvobozeného plnění. Samotný zahraniční zákazník fakturaci bez české DPH neurčuje.' },
        { q: 'Co napsat na fakturu, když nejsem plátce DPH?', a: 'Stačí poznámka „Dodavatel není plátcem DPH“. Zákon ji nevyžaduje, ale odběratel díky ní ví, proč na faktuře DPH není.' },
        { q: 'Může plátce DPH vystavit fakturu bez DPH?', a: 'Ano, například při splnění podmínek přenesené daňové povinnosti, u služby s místem plnění mimo tuzemsko nebo u osvobozeného plnění. Nejprve ověř použitelný režim a odpovídající údaje na dokladu.' },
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
