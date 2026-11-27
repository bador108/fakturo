import type { Post } from '../types'

export const poslatFakturuUcetni: Post = {
  slug: 'jak-poslat-fakturu-ucetni',
  title: 'Jak poslat fakturu účetní: Pohoda, ISDOC a UBL',
  seoTitle: 'Jak poslat fakturu účetní — Pohoda, ISDOC a UBL | Fakturo',
  description: 'Pošli účetní PDF, export pro Pohodu, ISDOC nebo UBL. Jak vybrat formát, předat roční přehled a sdílet odkaz jen pro čtení bez posílání hesla.',
  answer:
    'Účetní nejprve domluv formát a období. Jedno PDF stačí na kontrolu konkrétního dokladu, pro víc faktur je praktičtější strukturovaný export, například Pohoda XML, ISDOC nebo UBL, nebo odkaz jen pro čtení.',
  category: 'Automatizace',
  published: '2026-10-19',
  related: ['elektronicka-faktura-isdoc', 'nalezitosti-faktury', 'parovani-plateb-z-bankovniho-vypisu'],
  blocks: [
    { t: 'p', text: 'Jak poslat fakturu účetní, aby ji nemusela přepisovat? Článek porovnává PDF na kontrolu jednoho dokladu, Pohoda XML pro import do Pohody, ISDOC a UBL pro strukturovaná data a odkaz pro účetní místo hesla. Ukazuje také, jak faktury ve Fakturu vyexportovat.' },
    { t: 'h2', text: 'PDF na kontrolu jednoho dokladu' },
    { t: 'p', text: 'PDF si účetní otevře bez účetního programu. Pošli ho s číslem faktury a obdobím, ke kterému patří. Pokud řešíš opravu, přilož i související doklad. Soubor pojmenuj tak, aby šel později dohledat.' },
    { t: 'h2', text: 'Pohoda XML pro import do Pohody' },
    { t: 'p', text: 'Pracuje účetní v Pohodě? Domluv se na exportu Pohoda XML. Ve Fakturu vybereš rok a stáhneš soubor s vystavenými fakturami. Účetní před importem zkontroluje nastavení svého programu a případné duplicity.' },
    { t: 'h2', text: 'ISDOC a UBL pro strukturovaná data' },
    { t: 'p', text: '[ISDOC](/blog/elektronicka-faktura-isdoc) přenáší údaje faktury v podobě, kterou umí načíst podporovaný software. UBL je další strukturovaný formát. Předem si potvrď, který formát a verzi účetní program přijímá. Samotný export UBL neznamená odeslání přes síť Peppol.' },
    { t: 'h2', text: 'Jak vyexportovat faktury ve Fakturu' },
    { t: 'ol', items: ['Domluv se s účetní na formátu a roku, který potřebuje.', 'V přehledu faktur otevři účetní exporty.', 'Vyber rok a formát Pohoda XML, ISDOC nebo UBL.', 'Stáhni soubor a předej ho účetní domluvenou cestou. Před dalším importem ověř, které doklady už má.'] },
    { t: 'h2', text: 'Odkaz pro účetní místo hesla' },
    { t: 'p', text: 'Účetní můžeš zpřístupnit i přehled přes odkaz jen pro čtení. Neposílej jí své přihlašovací heslo. Odkaz předávej jen určené osobě a zruš ho, když už ho nepotřebuje. Účetní exporty i odkaz jsou od plánu Start, podrobnosti najdeš v [ceníku](/cenik). Které doklady soubor pro Pohodu a ISDOC obsahuje, popisuje stránka [export faktur do Pohody a ISDOC](/export-faktur-do-pohody).' },
    { t: 'tip', title: 'Doklady na jednom místě', text: '[Online fakturace](/) ti usnadní vystavení i předání dokladů. Projdi si [funkce Fakturo](/funkce) a začni s [fakturami zdarma](/faktura-online-zdarma). Exporty pro účetní přidáš v plánu Start.' },
    { t: 'faq', items: [
      { q: 'Stačí účetní poslat PDF faktury?', a: 'Pro kontrolu jednoho dokladu často ano. Pro hromadné zpracování se domluv na podporovaném strukturovaném formátu.' },
      { q: 'Jaký export zvolit pro Pohodu?', a: 'Pohoda XML. Předem si s účetní potvrď období a postup importu do jejího programu.' },
      { q: 'Je export UBL stejné jako odeslání přes Peppol?', a: 'Ne. UBL je datový formát. Doručení přes síť Peppol je samostatná služba a samotným stažením souboru neproběhne.' },
      { q: 'Jsou exporty a odkaz pro účetní zdarma?', a: 'Účetní exporty a odkaz jen pro čtení jsou ve Fakturu od plánu Start. Vystavování faktur ve Free plánu je zdarma pro až 5 klientů.' },
    ] },
  ],
}
