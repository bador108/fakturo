import type { Post } from '../types'

export const prenesenaDanovaPovinnost: Post = {
  slug: 'prenesena-danova-povinnost',
  title: 'Přenesená daňová povinnost a kdy fakturovat bez DPH',
  seoTitle: 'Přenesená daňová povinnost: kdy a jak fakturovat – Fakturo',
  description:
    'Co je přenesená daňová povinnost, kdy ji použít u stavebních prací a faktur do EU, co musí být na faktuře a jak daň přizná odběratel. S příkladem.',
  answer:
    'Při přenesené daňové povinnosti dodavatel fakturuje bez DPH a daň přizná odběratel, který si ji zároveň může odečíst. Na doklad patří poznámka „daň odvede zákazník“. U stavebních prací v oddílech 41 až 43 CZ-CPA je podmínkou, že odběratel je plátce DPH a práci kupuje pro svou ekonomickou činnost.',
  category: 'DPH',
  published: '2026-10-13',
  related: ['faktura-do-zahranici', 'nalezitosti-faktury', 'duzp-datum-zdanitelneho-plneni'],
  blocks: [
    {
      t: 'p',
      text: 'Normálně DPH vybíráš od klienta a odvádíš ji státu ty. Při **přenesené daňové povinnosti** (anglicky reverse charge) je to obráceně. Fakturuješ bez DPH a daň přizná odběratel, který si ji zároveň může odečíst. Stát tím brání podvodům, kdy dodavatel DPH vybral a zmizel.',
    },
    { t: 'h2', text: 'Kdy se přenesená daňová povinnost používá' },
    {
      t: 'ul',
      items: [
        '**Služby a zboží pro firmy v jiném státě EU** – nejčastější případ u freelancerů, podrobně v článku [faktura do zahraničí](/blog/faktura-do-zahranici)',
        '**Stavební a montážní práce** v Česku, pokud jsou dodavatel i odběratel plátci DPH',
        '**Dodání odpadu a šrotu** mezi plátci',
        '**Další vybrané zboží a služby**, které vyjmenovává zákon o DPH a nařízení vlády, třeba povolenky na emise nebo u některého zboží dodávky nad 100 000 Kč',
      ],
    },
    { t: 'h2', text: 'Stavební práce jako nejčastější případ' },
    {
      t: 'p',
      text: 'Řemeslníci a stavební firmy se s přenesenou daňovou povinností potkávají nejčastěji. Týká se prací, které spadají do **oddílů 41 až 43 klasifikace CZ-CPA**, tedy stavebních a montážních prací, instalací, elektrikářských, instalatérských nebo dokončovacích prací. Podmínkou je, že **odběratel je plátce DPH** a práci kupuje pro svou ekonomickou činnost.',
    },
    {
      t: 'p',
      text: 'Když stejnou práci děláš pro soukromou osobu nebo pro neplátce, přenesená daňová povinnost se nepoužije a fakturuješ běžně s DPH.',
    },
    { t: 'h2', text: 'Co musí být na faktuře' },
    {
      t: 'ul',
      items: [
        'DIČ dodavatele i odběratele',
        'Datum uskutečnění zdanitelného plnění, viz článek [DUZP](/blog/duzp-datum-zdanitelneho-plneni)',
        'Základ daně, tedy cena bez DPH',
        'Sdělení **„daň odvede zákazník“**',
        'Sazbu a výši DPH dodavatel uvádět nemusí, daň si dopočítá odběratel',
      ],
    },
    {
      t: 'p',
      text: 'Plátce takové plnění uvede v přiznání k DPH a v kontrolním hlášení. Odběratel ho přizná na výstupu a zároveň si DPH odečte na vstupu.',
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'p',
      text: 'Instalatér, plátce DPH, udělá pro stavební firmu rozvody vody za 100 000 Kč bez DPH. Vystaví fakturu na **100 000 Kč** s poznámkou „daň odvede zákazník“. Stavební firma ve svém přiznání přizná DPH 21 000 Kč a stejnou částku si odečte. Státu nic nedoplácí a instalatér žádnou DPH neodvádí.',
    },
    { t: 'h2', text: 'Nejčastější chyby' },
    {
      t: 'ul',
      items: [
        'Na faktuře je DPH, přestože jde o přenesenou daňovou povinnost. Odběratel si ji pak nemůže odečíst a doklad se musí opravovat.',
        'Přenesená daňová povinnost u neplátce nebo soukromé osoby, kde se nepoužije',
        'Chybí text „daň odvede zákazník“',
        'Špatně určený kód CZ-CPA. Když si nejsi jistý, domluv se s odběratelem a zaznamenej to ve smlouvě',
        'U faktury do EU neověřené DIČ odběratele ve VIES',
      ],
    },
    {
      t: 'p',
      text: 'Pokud chyba už nastala, vystavenou fakturu nepřepisuj. Postup popisuje článek [opravný daňový doklad a dobropis](/blog/opravny-danovy-doklad-dobropis).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Co znamená přenesená daňová povinnost?', a: 'DPH z plnění nepřizná dodavatel, ale odběratel. Dodavatel fakturuje bez DPH s poznámkou „daň odvede zákazník“ a odběratel daň přizná a zároveň si ji odečte.' },
        { q: 'Platí přenesená daňová povinnost pro neplátce?', a: 'V tuzemsku ne. Funguje jen mezi dvěma plátci DPH. Neplátce ji potká u služeb pro firmy v jiném státě EU, kdy se stává identifikovanou osobou.' },
        { q: 'Kterých stavebních prací se týká?', a: 'Stavebních a montážních prací zařazených do oddílů 41 až 43 klasifikace CZ-CPA, pokud je odběratel plátce DPH a práci kupuje pro své podnikání.' },
        { q: 'Uvádí se na faktuře sazba DPH?', a: 'Dodavatel sazbu ani výši daně uvádět nemusí. Povinné je sdělení „daň odvede zákazník“, DIČ obou stran a základ daně.' },
        { q: 'Je reverse charge totéž co přenesená daňová povinnost?', a: 'Ano. Reverse charge je anglický název pro stejný režim, používá se hlavně u faktur do jiných států EU.' },
      ],
    },
    {
      t: 'tip',
      title: 'Reverse charge jedním zaškrtnutím',
      text: 'Ve Fakturu u faktury zaškrtneš přenesenou daňovou povinnost. DPH se nevyčíslí a na faktuře se objeví text „Daň odvede zákazník“. Funguje to i ve [zdarma plánu](/cenik). Vyzkoušet to můžeš v [generátoru zdarma](/faktura-online-zdarma).',
    },
  ],
}
