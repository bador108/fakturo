import type { Post } from '../types'
import { VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE } from '../sources'

export const fakturaNeplatceDph: Post = {
  slug: 'faktura-neplatce-dph',
  title: 'Faktura neplátce DPH: vzor a vystavení online',
  seoTitle: 'Faktura neplátce DPH: vzor PDF a online zdarma – Fakturo',
  description:
    'Faktura neplátce DPH v Česku: vzor PDF, šablona Word a Excel, kontrola údajů a vystavení online zdarma bez registrace.',
  answer:
    'Běžná tuzemská faktura českého neplátce DPH neobsahuje vyčíslenou daň. DIČ na ni uvádět nemusí; pokud ho uvede, nesmí z faktury vyplývat, že je plátcem DPH, a identifikační údaje podnikatele se řídí § 435 občanského zákoníku. Tento postup neplatí pro zahraničí, přenesenou daňovou povinnost ani osvobozené plnění.',
  category: 'Základy fakturace',
  published: '2026-09-21',
  updated: '2026-11-30',
  related: ['vzor-faktury', 'faktura-bez-dph', 'nalezitosti-faktury', 'faktura-mezi-platcem-a-neplatcem-dph'],
  sources: [VAT_ACT, ACCOUNTING_ACT, CIVIL_CODE],
  blocks: [
    {
      t: 'p',
      text: 'Tento postup je pro běžnou tuzemskou fakturu českého neplátce DPH; pokud je důvodem faktury bez daně zahraničí, přenesená daňová povinnost nebo osvobozené plnění, přečti si místo něj článek [faktura bez DPH: reverse charge, zahraničí a osvobození](/blog/faktura-bez-dph). Faktura neplátce neobsahuje vyčíslenou daň. Vlastní doklad vytvoříš v [generátoru pro neplátce zdarma](/faktura-online-zdarma?neplatce=1), nebo si níže stáhni vzor a vyplň šablonu. Jednorázové PDF bez registrace popisuje stránka [faktura online zdarma](/faktura-online-zdarma), krok za krokem pak [jak vystavit fakturu online](/blog/jak-vystavit-fakturu).',
    },
    {
      t: 'downloads',
      title: 'Vzor faktury neplátce DPH ke stažení',
      items: [
        { href: '/blog/vzory/vzor-faktura-neplatce-dph.pdf', label: 'Vyplněný vzor faktury neplátce DPH v PDF', format: 'PDF' },
        { href: '/blog/vzory/vzor-faktury-neplatce-dph.xlsx', label: 'Šablona neplátce DPH v Excelu se součtem položek', format: 'Excel' },
        { href: '/blog/vzory/vzor-faktury-neplatce-dph.docx', label: 'Upravitelná šablona neplátce DPH ve Wordu', format: 'Word' },
      ],
    },
    {
      t: 'p',
      text: 'Pokud řešíš zahraničního zákazníka, reverse charge nebo osvobozené plnění, zvol postup podle přehledu [faktur bez DPH](/blog/faktura-bez-dph). [Vzor faktury pro neplátce DPH](/blog/vzor-faktury) ke stažení je v článku se vzory. Co na doklad patří, shrnuje přehled [náležitostí faktury](/blog/nalezitosti-faktury).',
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
    { t: 'h2', text: 'Povinné, doporučené a zakázané údaje' },
    {
      t: 'table',
      caption: 'Běžná tuzemská faktura českého neplátce DPH. U účetního dokladu se přidají náležitosti § 11 zákona o účetnictví.',
      headers: ['Údaj', 'Zařazení', 'Poznámka'],
      rows: [
        ['Jméno nebo firma, adresa a IČO dodavatele', 'Potřebné', 'Na obchodní listině i údaj o zápisu podle § 435 občanského zákoníku'],
        ['Označení odběratele (název nebo jméno, adresa, IČO)', 'Potřebné', 'Aby bylo jasné, komu doklad patří'],
        ['Číslo faktury a datum vystavení', 'Potřebné', 'Číslo musí být jedinečné a navazovat na tvoji řadu'],
        ['Popis plnění, množství, cena a částka k úhradě', 'Potřebné', 'Bez vyčísleného DPH'],
        ['Datum splatnosti, účet a variabilní symbol', 'Doporučené', 'Pomáhají s platbou, obecně to není povinná náležitost každé faktury'],
        ['Poznámka „Dodavatel není plátcem DPH“', 'Doporučené', 'Zákon ji nevyžaduje, odběrateli ale ušetří dotaz'],
        ['DIČ dodavatele', 'Není nutné', 'Neplátce ho na faktuře uvádět nemusí; pokud ho uvede, nesmí z faktury vyplývat, že je plátcem'],
        ['Vyčíslené DPH nebo nadpis „daňový doklad“', 'Zakázané', 'Neplátce daň vyčíslit nesmí, jinak by ji mohl muset odvést'],
      ],
    },
    { t: 'tool', id: 'invoice-checker' },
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
    { t: 'h2', text: 'Neplátce fakturuje plátci' },
    {
      t: 'p',
      text: 'Fakturu plátci DPH vystavíš stejně jako každou jinou fakturu neplátce: bez vyčíslené daně. Odběratel si z ní DPH neodečte a zaúčtuje celou částku jako náklad. Kdo daň uvádí a kdo si ji může odečíst, popisuje článek [faktura mezi plátcem a neplátcem DPH](/blog/faktura-mezi-platcem-a-neplatcem-dph).',
    },
    { t: 'h2', text: 'Jak ji vystavit online zdarma' },
    {
      t: 'ol',
      items: [
        'Otevři [generátor faktury pro neplátce DPH](/faktura-online-zdarma?neplatce=1). Registrace není potřeba.',
        'Vyplň dodavatele a odběratele. Údaje firmy můžeš vyhledat v ARES podle IČO a potom je zkontrolovat.',
        'Doplň číslo faktury podle své řady, data, položky a ceny. Ověř, že číslo už nepoužívá jiná tvoje faktura.',
        'Zkontroluj součet, účet a variabilní symbol. Stáhni PDF, otevři ho a projdi údaje před odesláním odběrateli.',
      ],
    },
    {
      t: 'p',
      text: 'S vyplněným IBANem bude mít faktura i QR kód pro platbu. Pokud potřebuješ spíš upravovat soubor v počítači, stáhni Word nebo Excel nahoře v článku; rozdíly mezi formáty vysvětluje [průvodce vzory faktur](/blog/vzor-faktury).',
    },
    { t: 'h2', text: 'Kdy se z neplátce stane plátce' },
    {
      t: 'p',
      text: 'Když tvůj obrat za kalendářní rok přesáhne zákonný limit, musíš se stát plátcem. Podrobně to popisuje článek [Kdy se OSVČ musí stát plátcem DPH](/blog/kdy-se-stat-platcem-dph). Od té chvíle se mění i podoba tvých faktur, viz [náležitosti faktury](/blog/nalezitosti-faktury). Pozor také na služby pro firmy z jiných států EU. Kvůli nim se z neplátce stává identifikovaná osoba, i když plátcem DPH není, viz [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Co musí obsahovat faktura neplátce DPH?', a: 'Povinné jsou identifikační údaje podnikatele podle § 435 občanského zákoníku, typicky jméno, adresa, IČO a údaj o zápisu. Daň na běžnou tuzemskou fakturu nevyčísluj. DIČ uvádět nemusíš; pokud ho uvedeš, nesmí z dokladu vyplývat, že jsi plátcem DPH. Razítko ani vyčíslenou DPH faktura neplátce povinně mít nemusí.' },
        { q: 'Musí faktura neplátce obsahovat DIČ?', a: 'Ne. DIČ může mít i neplátce, ale na běžné tuzemské faktuře ho uvádět nemusí. Pokud ho uvede, nesmí z dokladu vyplývat, že je plátcem DPH. Povinné jsou identifikační údaje podle § 435 občanského zákoníku, typicky jméno, adresa, IČO a údaj o zápisu. Daň na takovou fakturu nevyčísluj.' },
        { q: 'Musí neplátce psát na fakturu, že není plátce DPH?', a: 'Zákon větu „dodavatel není plátcem DPH“ nevyžaduje, ale je to dobrý zvyk. Odběratel hned ví, proč na faktuře daň chybí, a méně se dožaduje rozpisu DPH. Ve Fakturu se tahle poznámka doplní, když v generátoru odškrtneš políčko Plátce DPH. Vyčíslená daň na faktuře neplátce být nesmí.' },
        { q: 'Musí být na faktuře neplátce datum zdanitelného plnění?', a: 'Ne. Datum uskutečnění zdanitelného plnění patří na daňový doklad plátce DPH podle § 29 zákona o DPH. Neplátce ho může uvést jako datum dodání, ale u běžné tuzemské faktury to povinné není. Hodí se uvést datum vystavení, popis práce a částku k úhradě.' },
        { q: 'Můžu fakturu neplátce poslat jen e-mailem v PDF?', a: 'Běžnou fakturu můžeš předat e-mailem jako PDF, pokud s tím odběratel souhlasí. Razítko obecně povinné není. Jde-li o účetní doklad, zajisti náležitosti a případný podpisový záznam podle § 11 zákona o účetnictví; nemusí být přímo na zákaznickém PDF. Povinné údaje podnikatele tím nemizí, pořád platí § 435 občanského zákoníku.' },
        { q: 'Jak vystavit fakturu pro neplátce DPH online zdarma?', a: 'Otevři [generátor faktur](/faktura-online-zdarma?neplatce=1), odškrtni políčko Plátce DPH, vyplň dodavatele, odběratele a položky a stáhni PDF. Registrace ani karta k tomu nejsou potřeba. Na dokladu bude jedna cena bez vyčíslené daně a poznámka, že dodavatel není plátcem DPH. Údaje načtené z ARESu podle IČO vždy zkontroluj.' },
      ],
    },
    {
      t: 'tip',
      title: 'Plátce i neplátce ve Fakturu',
      text: 'U každé faktury si přepneš, jestli jsi plátce DPH, a doklad se podle toho vystaví. Začít můžeš [zdarma](/sign-up), neomezeně faktur je v ceně.',
    },
  ],
}
