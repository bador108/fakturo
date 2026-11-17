import type { Post } from '../types'

export const fakturaFyzickeOsobe: Post = {
  slug: 'faktura-fyzicke-osobe',
  title: 'Faktura pro fyzickou osobu bez IČO',
  seoTitle: 'Faktura pro fyzickou osobu bez IČO (soukromníka): co na ni napsat – Fakturo',
  description:
    'Jak vystavit fakturu soukromé osobě, která nemá IČO: jaké údaje o odběrateli stačí, jak je to s DPH a splatností, platbou v hotovosti a kdy stačí účtenka.',
  answer:
    'Fakturu soukromé osobě bez IČO vystavíš skoro stejně jako firmě. U odběratele stačí jméno, příjmení a adresa, IČO ani DIČ nevyplňuješ. Fyzická osoba podnikatel s IČO je jiný případ: fakturuješ jí jako firmě.',
  category: 'Zakázky a klienti',
  published: '2026-10-13',
  related: ['nalezitosti-faktury', 'splatnost-faktury', 'danovy-doklad'],
  blocks: [
    {
      t: 'p',
      text: 'Ne každý zákazník je firma. Řemeslník opravuje koupelnu v bytě, fotograf fotí svatbu, lektor učí angličtinu. Zákazník je soukromá osoba bez IČO, a přesto po tobě často chce fakturu. Vystavíš ji skoro stejně jako firmě.',
    },
    { t: 'h2', text: 'Fyzická osoba nebo podnikatel' },
    {
      t: 'p',
      text: '**Fyzická osoba podnikatel** (OSVČ) má IČO a fakturuješ jí jako firmě. **Soukromá osoba** bez IČO je spotřebitel. Rozhoduje, jestli od tebe kupuje pro své podnikání, nebo pro sebe.',
    },
    { t: 'h2', text: 'Co napsat do odběratele' },
    {
      t: 'ul',
      items: [
        '**Jméno a příjmení**',
        '**Adresu bydliště**',
        'IČO a DIČ nevyplňuješ, soukromá osoba je nemá',
        'Rodné číslo ani datum narození na fakturu nepatří, nejsou potřeba a jde o citlivé údaje',
        'E-mail nebo telefon je dobrovolný, hodí se pro odeslání faktury',
      ],
    },
    {
      t: 'p',
      text: 'Ostatní údaje zůstávají stejné jako u každé faktury, viz [náležitosti faktury](/blog/nalezitosti-faktury).',
    },
    { t: 'h2', text: 'Když nejsi plátce DPH' },
    {
      t: 'p',
      text: 'Nic se nemění. Vystavíš běžnou fakturu bez DPH s poznámkou, že nejsi plátce. Vzor najdeš v článku [faktura pro neplátce DPH](/blog/faktura-neplatce-dph).',
    },
    { t: 'h2', text: 'Když jsi plátce DPH' },
    {
      t: 'p',
      text: 'Spotřebitelům musíš ceny uvádět **včetně DPH**, takže i v nabídce počítej s konečnou cenou. Do 10 000 Kč včetně DPH můžeš vystavit [zjednodušený daňový doklad](/blog/danovy-doklad), na kterém zákazník uvedený být nemusí. U vyšších částek, nebo když zákazník chce, vystav běžnou fakturu s jeho jménem a adresou.',
    },
    { t: 'h2', text: 'Splatnost' },
    {
      t: 'p',
      text: 'Zákonná splatnost 30 dní platí jen mezi podnikateli. Spotřebitel bez sjednané splatnosti má zaplatit bez zbytečného odkladu. Proto na fakturu vždy napiš konkrétní datum splatnosti. Víc v článku [splatnost faktury](/blog/splatnost-faktury).',
    },
    { t: 'h2', text: 'Platba v hotovosti' },
    {
      t: 'ul',
      items: [
        'Hotovost přijmout můžeš, platba nad **270 000 Kč** ale musí jít převodem',
        'Na fakturu napiš „Uhrazeno v hotovosti“ s datem, nebo zákazníkovi vystav příjmový doklad',
        'Elektronická evidence tržeb je od roku 2023 zrušená, nic dalšího evidovat nemusíš',
      ],
    },
    { t: 'h2', text: 'Faktura nebo účtenka' },
    {
      t: 'p',
      text: 'U drobných prodejů zaplacených na místě obvykle stačí účtenka nebo příjmový doklad. Fakturu se vyplatí vystavit, když zákazník platí převodem, když jde o větší zakázku nebo když ji výslovně chce, třeba kvůli záruce nebo pojišťovně.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Můžu vystavit fakturu bez IČO odběratele?', a: 'Ano. U soukromé osoby stačí jméno, příjmení a adresa. IČO ani DIČ nevyplňuješ.' },
        { q: 'Musí být na faktuře rodné číslo zákazníka?', a: 'Ne. Rodné číslo ani datum narození na fakturu nepatří, nejsou potřeba.' },
        { q: 'Platí pro soukromou osobu splatnost 30 dní?', a: 'Ne. Zákonných 30 dní platí mezi podnikateli. Soukromé osobě napiš na fakturu konkrétní datum splatnosti.' },
        { q: 'Jaký je limit pro platbu v hotovosti?', a: '270 000 Kč. Vyšší platba musí jít bezhotovostně, a to i když ji zákazník rozdělí na víc souvisejících plateb.' },
        { q: 'Musí plátce DPH uvádět soukromé osobě cenu s DPH?', a: 'Ano. Spotřebitelům se ceny uvádějí včetně DPH, na faktuře plátce pak rozepíše základ a DPH.' },
      ],
    },
    {
      t: 'tip',
      title: 'Soukromí zákazníci ve Fakturu',
      text: 'Zákazníka bez IČO uložíš jen se jménem a adresou a příště ho vybereš jedním kliknutím. Na faktuře je QR platba, takže zákazník zaplatí rovnou z mobilu. Jednorázovou fakturu vystavíš i v [generátoru faktur](/faktura-online-zdarma).',
    },
  ],
}
