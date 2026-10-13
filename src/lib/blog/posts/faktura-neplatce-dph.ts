import type { Post } from '../types'

export const fakturaNeplatceDph: Post = {
  slug: 'faktura-neplatce-dph',
  title: 'Faktura pro neplátce DPH se vzorem ke stažení',
  seoTitle: 'Faktura pro neplátce DPH: vzor ke stažení (PDF) i online zdarma – Fakturo',
  description:
    'Jak vypadá faktura, když nejsi plátce DPH. Vzor ke stažení v PDF, co na ni napsat, co na ní být nesmí a jak ji vystavit online zdarma.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-10-13',
  related: ['nalezitosti-faktury', 'kdy-se-stat-platcem-dph', 'zalohova-faktura-nebo-danovy-doklad'],
  blocks: [
    {
      t: 'p',
      text: 'Pokud nejsi plátce DPH, je fakturace jednodušší. Nepočítáš daň a nerozepisuješ sazby. Pořád ale musí být z faktury jasné, kdo komu co fakturuje a kolik má zaplatit. Takhle vypadá hotová faktura neplátce:',
    },
    {
      t: 'figure',
      src: '/blog/vzory/faktura-neplatce-dph.webp',
      width: 1400,
      height: 1458,
      alt: 'Vzor faktury neplátce DPH: dodavatel Jana Nováková, odběratel Studio Pixel s.r.o., dvě položky, k úhradě 24 850 Kč, QR platba a poznámka Dodavatel není plátcem DPH',
      caption: 'Vzor faktury neplátce DPH vystavené ve Fakturu.',
      pdf: '/blog/vzory/vzor-faktura-neplatce-dph.pdf',
    },
    { t: 'h2', text: 'Co na ni napsat' },
    {
      t: 'ul',
      items: [
        'Tvoje jméno a příjmení nebo obchodní firma a adresa',
        'Tvoje IČO',
        'Údaje odběratele: název nebo jméno, adresa a IČO',
        'Číslo faktury',
        'Datum vystavení a datum splatnosti',
        'Popis toho, co fakturuješ, s množstvím a cenou',
        'Celková částka k úhradě',
        'Číslo účtu a variabilní symbol',
      ],
    },
    {
      t: 'p',
      text: 'Datum uskutečnění zdanitelného plnění (DUZP) neplátce uvádět nemusí, je to údaj z daňového dokladu plátce. Pokud ho na faktuře máš, nevadí to, slouží jako datum dodání.',
    },
    { t: 'h2', text: 'Co na ní být nesmí' },
    {
      t: 'p',
      text: 'Neplátce nesmí na dokladu vyčíslit DPH. Kdyby to udělal, může být povinen tu daň odvést státu, i když ji od klienta nikdy nevybral. Na faktuře neplátce proto nehledej žádný řádek s DPH ani nadpis „daňový doklad“. Další situace, kdy se fakturuje bez DPH, shrnuje článek [faktura bez DPH](/blog/faktura-bez-dph).',
    },
    { t: 'h2', text: 'Poznámku o neplátci napsat můžeš' },
    {
      t: 'p',
      text: 'Zákon větu „Nejsem plátce DPH“ nevyžaduje, ale odběrateli ušetří dotaz. Stačí krátká poznámka pod částkou, ve vzoru výše je to „Dodavatel není plátcem DPH“.',
    },
    { t: 'h2', text: 'Jak ji vystavit online zdarma' },
    {
      t: 'p',
      text: 'Nemusíš nic instalovat ani se registrovat. Otevři [generátor faktury pro neplátce DPH](/generator?neplatce=1), doplň IČO (údaje se načtou z ARESu), přidej položky a stáhni PDF. S vyplněným číslem účtu bude mít faktura i QR kód pro platbu.',
    },
    { t: 'h2', text: 'Kdy se z neplátce stane plátce' },
    {
      t: 'p',
      text: 'Když tvůj obrat za kalendářní rok přesáhne zákonný limit, musíš se stát plátcem. Podrobně to popisuje článek [Kdy se OSVČ musí stát plátcem DPH](/blog/kdy-se-stat-platcem-dph). Od té chvíle se mění i podoba tvých faktur, viz [náležitosti faktury](/blog/nalezitosti-faktury). Pozor také na služby pro firmy z jiných států EU. Kvůli nim se z neplátce stává identifikovaná osoba, i když plátcem DPH není, viz [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Musí faktura neplátce obsahovat DIČ?', a: 'Ne. DIČ může mít i neplátce, ale na faktuře ho uvádět nemusí. Pokud ho uvede, nesmí z faktury vyplývat, že je plátcem DPH.' },
        { q: 'Musí neplátce psát na fakturu, že není plátce DPH?', a: 'Zákon to nevyžaduje, ale je to dobrý zvyk. Odběratel hned ví, proč na faktuře žádná DPH není.' },
        { q: 'Musí být na faktuře neplátce datum zdanitelného plnění?', a: 'Ne, DUZP patří na daňový doklad plátce DPH. Neplátce ho může uvést jako datum dodání, ale nemusí.' },
        { q: 'Můžu fakturu neplátce poslat jen e-mailem v PDF?', a: 'Ano. Faktura v PDF je plnohodnotná a nepotřebuje razítko ani podpis.' },
        { q: 'Jak vystavit fakturu pro neplátce DPH online zdarma?', a: 'V [generátoru faktur](/generator?neplatce=1) bez registrace. Vyplníš dodavatele, odběratele a položky a stáhneš hotové PDF.' },
      ],
    },
    {
      t: 'tip',
      title: 'Plátce i neplátce ve Fakturu',
      text: 'U každé faktury si přepneš, jestli jsi plátce DPH, a doklad se podle toho vystaví. Začít můžeš [zdarma](/sign-up), neomezeně faktur je v ceně.',
    },
  ],
}
