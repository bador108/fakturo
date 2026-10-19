import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE } from '../sources'

export const fakturaNeplatceDph: Post = {
  slug: 'faktura-neplatce-dph',
  title: 'Faktura neplátce DPH: vzor a vystavení online',
  seoTitle: 'Faktura neplátce DPH: vzor PDF a online zdarma – Fakturo',
  description:
    'Jak vypadá faktura, když nejsi plátce DPH. Vzor ke stažení v PDF, co na ni napsat, co na ní být nesmí a jak ji vystavit online zdarma.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-10-19',
  related: ['nalezitosti-faktury', 'kdy-se-stat-platcem-dph', 'zalohova-faktura-nebo-danovy-doklad'],
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE],
  blocks: [
    {
      t: 'p',
      text: 'Faktura neplátce DPH neobsahuje vyčíslenou daň. Potřebuješ vlastní doklad? Otevři [generátor faktury pro neplátce zdarma](/generator?neplatce=1), doplň údaje a stáhni PDF bez registrace. Níže najdeš vzor a vysvětlení, co na fakturu patří.',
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
      text: 'Na běžné tuzemské faktuře neplátce se DUZP podle zákona o DPH nevyžaduje. Datum dodání ale může být důležité pro tvou evidenci nebo účetnictví. Splatnost, účet a variabilní symbol pomáhají s platbou; nejde o univerzální zákonné náležitosti každé faktury. Na obchodní listině uveď i údaj o zápisu v příslušném rejstříku nebo evidenci podle § 435 občanského zákoníku.',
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
      text: 'Nemusíš nic instalovat ani se registrovat. Otevři [generátor faktury pro neplátce DPH](/generator?neplatce=1), doplň IČO a spusť vyhledání v ARES, přidej položky a stáhni PDF. S vyplněným IBANem bude mít faktura i QR kód pro platbu.',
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
        { q: 'Můžu fakturu neplátce poslat jen e-mailem v PDF?', a: 'Běžnou fakturu můžeš předat e-mailem jako PDF. Razítko obecně povinné není. Pokud jde o účetní doklad, zajisti také náležitosti a případný podpisový záznam podle zákona o účetnictví; nemusí být přímo na zákaznickém PDF.' },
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
