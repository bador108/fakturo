import type { Post } from '../types'

export const fakturaVEurech: Post = {
  slug: 'faktura-v-eurech',
  title: 'Faktura v eurech a jiné cizí měně',
  seoTitle: 'Faktura v eurech: kurz ČNB, DPH a jak ji vystavit – Fakturo',
  description:
    'Jak vystavit fakturu v EUR nebo USD, jaký kurz ČNB použít, proč musí plátce uvést DPH v korunách a co je kurzový rozdíl. Pro plátce i neplátce DPH.',
  answer:
    'Fakturovat v eurech nebo dolarech zákon nezakazuje, měnu si domluvíš s klientem. Neplátce může mít celou fakturu v cizí měně a částky v korunách uvádět nemusí, příjem ale do daňové evidence zapíše v korunách. Plátce musí uvést DPH i v korunách.',
  category: 'DPH',
  published: '2026-10-13',
  related: ['faktura-do-zahranici', 'duzp-datum-zdanitelneho-plneni', 'nalezitosti-faktury'],
  blocks: [
    {
      t: 'p',
      text: 'Fakturovat v eurech nebo dolarech je běžné a zákon to nijak nezakazuje. Měnu si domluvíš s klientem. Rozdíl mezi plátcem a neplátcem DPH je hlavně v tom, co musí být na faktuře v korunách.',
    },
    { t: 'h2', text: 'Neplátce DPH' },
    {
      t: 'p',
      text: 'Neplátce může mít celou fakturu v eurech a žádnou částku v korunách uvádět nemusí. Příjem si ale do daňové evidence zapíše v korunách. Přepočte ho kurzem ČNB ke dni přijetí platby, nebo jednotným kurzem, který vyhlašuje Generální finanční ředitelství za celý rok. Zvolený způsob používej po celý rok stejně.',
    },
    { t: 'h2', text: 'Plátce DPH uvádí daň i v korunách' },
    {
      t: 'p',
      text: 'Plátce může mít položky a celkovou částku v cizí měně, ale **výši DPH musí na daňovém dokladu uvést i v korunách**. Pro přepočet použije kurz ČNB platný ke dni, kdy vznikla povinnost přiznat daň, obvykle k [DUZP](/blog/duzp-datum-zdanitelneho-plneni). Na faktuře je dobré uvést i použitý kurz.',
    },
    {
      t: 'ul',
      items: [
        'ČNB vyhlašuje kurzy každý pracovní den. O víkendu a ve svátek se použije kurz vyhlášený v poslední pracovní den předtím.',
        'Nejpřehlednější je rekapitulace DPH v korunách: základ daně, sazba a DPH podle sazeb.',
        'U služeb pro firmy v jiném státě EU se DPH nevyčísluje vůbec, viz [faktura do zahraničí](/blog/faktura-do-zahranici). Základ ale do přiznání přepočteš na koruny stejným kurzem.',
      ],
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'p',
      text: 'Plátce fakturuje českému klientovi 2 000 EUR bez DPH s DUZP 30. září. Kurz ČNB k tomu dni je například 24,50 Kč za euro. Na faktuře bude základ 2 000 EUR, DPH 21 % 420 EUR a celkem 2 420 EUR. V rekapitulaci v korunách pak základ 49 000 Kč a **DPH 10 290 Kč**, kterou plátce přizná za září.',
    },
    { t: 'h2', text: 'Kurzový rozdíl' },
    {
      t: 'p',
      text: 'Klient zaplatí později než v den DUZP a kurz se mezitím změní. Ve skutečnosti tak dostaneš o něco víc nebo míň korun, než ukazuje faktura. Tomu se říká kurzový rozdíl. V účetnictví se účtuje jako kurzový zisk nebo ztráta, v daňové evidenci ho zachytíš tím, že příjem zapíšeš kurzem ke dni platby. DPH se kvůli kurzovému rozdílu neopravuje.',
    },
    { t: 'h2', text: 'Účet a platba v eurech' },
    {
      t: 'ul',
      items: [
        'Na fakturu napiš **IBAN** a **BIC (SWIFT)**. Klient z eurozóny pošle SEPA platbu, která dorazí obvykle do druhého dne.',
        'Eurový účet není povinný, ale ušetříš na konverzi. Na korunový účet ti banka eura převede svým kurzem.',
        'Neuváděj na jedné faktuře dvě částky k úhradě v různých měnách. Klient pak neví, kterou zaplatit.',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Můžu jako neplátce fakturovat v eurech?', a: 'Ano. Celá faktura může být v eurech. Příjem si do daňové evidence přepočteš na koruny kurzem ČNB ke dni platby nebo jednotným kurzem.' },
        { q: 'Jaký kurz použít na faktuře v cizí měně?', a: 'Plátce DPH použije kurz ČNB platný ke dni vzniku povinnosti přiznat daň, nejčastěji k DUZP. Když ČNB ten den kurz nevyhlásila, platí poslední vyhlášený.' },
        { q: 'Musí být DPH na faktuře v korunách?', a: 'Ano, u plátce DPH vždy. Ostatní částky můžou zůstat v cizí měně.' },
        { q: 'Musím mít eurový účet?', a: 'Nemusíš. Platba v eurech ti přijde i na korunový účet, jen ji banka převede svým kurzem a často si za to účtuje.' },
        { q: 'Opravuje se DPH, když klient zaplatí za jiný kurz?', a: 'Ne. DPH se počítá kurzem ke dni vzniku povinnosti přiznat daň. Rozdíl při platbě je kurzový zisk nebo ztráta.' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktury v EUR a USD ve Fakturu',
      text: 'V plánu Start vystavíš fakturu v eurech nebo dolarech. Kurz ČNB k DUZP se načte sám a plátci DPH se na faktuře objeví rekapitulace DPH v korunách. [Založ účet zdarma](/sign-up) a podívej se na [ceník](/cenik).',
    },
  ],
}
