import type { Post } from '../types'
import { VAT_WITHOUT_TAX, CROSS_BORDER_VAT, VIES_CHECK } from '../sources'

export const fakturaBezDph: Post = {
  slug: 'faktura-bez-dph',
  title: 'Faktura bez DPH: reverse charge, zahraničí a osvobození',
  seoTitle: 'Faktura bez DPH: reverse charge a osvobození – Fakturo',
  description:
    'Faktura bez DPH u plátce: přenesená daňová povinnost, zahraničí a osvobozená plnění. Jaký text na doklad patří a na co si dát pozor.',
  answer:
    'Plátce DPH může vystavit fakturu bez vyčíslené české daně jen z konkrétního důvodu: přenesená daňová povinnost, místo plnění mimo tuzemsko, nebo plnění osvobozené od daně. Samotný zahraniční zákazník k tomu nestačí. Běžná tuzemská faktura neplátce je jiný případ: daň se na ni nevyčísluje a nesmí se na ni objevit.',
  category: 'DPH',
  published: '2026-10-13',
  updated: '2026-11-29',
  related: ['faktura-neplatce-dph', 'faktura-mezi-platcem-a-neplatcem-dph', 'vzor-faktury', 'prenesena-danova-povinnost', 'faktura-do-zahranici', 'faktura-anglicky'],
  sources: [VAT_WITHOUT_TAX, CROSS_BORDER_VAT, VIES_CHECK],
  blocks: [
    {
      t: 'p',
      text: 'Níže je, kdy nejsi plátce DPH, jak funguje přenesená daňová povinnost, jak je to se službami a zbožím do zahraničí a s plněními osvobozenými od DPH. Najdeš tu i to, co na fakturu bez DPH napsat, a nejčastější chyby. Cenovka „bez DPH“ v nabídce na fakturu bez DPH sama nestačí.',
    },
    { t: 'h2', text: 'Když nejsi plátce DPH' },
    {
      t: 'p',
      text: 'Běžná tuzemská faktura neplátce je jiný případ: daň se na ni nevyčísluje a nesmí se na ni objevit. Podrobný vzor a kontrolu údajů najdeš v článku [faktura neplátce DPH](/blog/faktura-neplatce-dph). Kdo si z ní daň odečte a kdo ne, popisuje článek [co si odečte plátce z faktury neplátce](/blog/faktura-mezi-platcem-a-neplatcem-dph).',
    },
    { t: 'h2', text: 'Přenesená daňová povinnost' },
    {
      t: 'p',
      text: 'Při přenesené daňové povinnosti přiznává daň odběratel. Tuzemský režim a přeshraniční služby mají odlišné podmínky; ne každá služba pro zahraniční firmu do tohoto režimu patří. Nejprve ověř druh plnění a postavení odběratele, potom použij odpovídající text „daň odvede zákazník“. Podrobně v článku [přenesená daňová povinnost](/blog/prenesena-danova-povinnost).',
    },
    { t: 'h2', text: 'Služby a zboží do zahraničí' },
    {
      t: 'p',
      text: 'U služby podle základního B2B pravidla je místo plnění u podnikatelského příjemce, případně jeho přijímající provozovny. Pokud je mimo Česko, českou DPH zpravidla neúčtuješ; v EU ji obvykle přizná zákazník. Některé služby mají vlastní pravidla. U zboží do EU a vývozu musíš splnit podmínky osvobození, nestačí zahraniční adresa zákazníka. Postup a výjimky vysvětluje [faktura do zahraničí](/blog/faktura-do-zahranici). Pro zahraničního klienta se hodí i [faktura v angličtině](/blog/faktura-anglicky).',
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
      text: 'U faktury přepneš, jestli jsi plátce DPH, nebo zaškrtneš přenesenou daňovou povinnost. Správný text se na faktuře objeví sám. Jednorázovou fakturu bez DPH vystavíš i v [generátoru pro neplátce](/faktura-online-zdarma?neplatce=1).',
    },
  ],
}
