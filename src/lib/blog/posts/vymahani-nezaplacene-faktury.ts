import type { Post } from '../types'
import { CIVIL_CODE, LATE_PAYMENT_DECREE, LATE_PAYMENT_INTEREST, REPO_RATE_HISTORY, VAT_ACT } from '../sources'

// Text je návrh k lidské kontrole řádek po řádku. Před zveřejněním ho musí zkontrolovat právník nebo účetní.
export const vymahaniNezaplaceneFaktury: Post = {
  slug: 'vymahani-nezaplacene-faktury',
  title: 'Klient nezaplatil fakturu. Jak ji vymáhat krok za krokem',
  seoTitle: 'Nezaplacená faktura: promlčení a platební rozkaz',
  description:
    'Co dělat, když klient po upomínkách nezaplatí fakturu: promlčení, úrok z prodlení, výzva před žalobou, elektronický platební rozkaz a soudní poplatky. S příkladem na 48 400 Kč.',
  answer:
    'Promlčecí lhůta u pohledávky z faktury je obecně tři roky a než podáš návrh k soudu, pošli výzvu k zaplacení. U jasné a listinami doložené pohledávky lze podat návrh na elektronický platební rozkaz. Od splatnosti můžeš chtít zákonný úrok z prodlení, mezi podnikateli i paušál 1 200 Kč.',
  category: 'Platby a upomínky',
  published: '2026-11-29',
  updated: '2026-11-30',
  related: [
    'upominka-nezaplacena-faktura',
    'splatnost-faktury',
    'zalohova-faktura-nebo-danovy-doklad',
    'opravny-danovy-doklad-dobropis',
  ],
  blocks: [
    {
      t: 'p',
      text: 'Když klient po upomínkách fakturu pořád nezaplatí, řeší se už vymáhání, ne připomínka. Tenhle článek začíná tam, kde končí upomínky: popisuje promlčení, úrok z prodlení a cestu k soudu, zatímco vzory textů upomínek najdeš v článku [upomínka nezaplacené faktury](/blog/upominka-nezaplacena-faktura). Není to právní poradna. U konkrétního sporu se zeptej právníka.',
    },
    { t: 'h2', text: 'Když faktura visí po splatnosti' },
    {
      t: 'p',
      text: 'Obecná promlčecí lhůta je tři roky. Než podáš návrh k soudu, pošli výzvu k zaplacení. U jasné a doložené pohledávky lze podat návrh na elektronický platební rozkaz. Od dne po splatnosti smíš chtít zákonný úrok z prodlení. Mezi podnikateli k tomu přistupuje paušální náhrada nákladů, nejméně 1 200 Kč za pohledávku.',
    },
    // Skutečný snímek z appky Fakturo, smyšlené údaje. Návrh popisku – nutná lidská kontrola.
    {
      t: 'figure',
      src: '/screenshots/upominky/prehled-po-splatnosti.webp',
      width: 1600,
      height: 597,
      alt: 'Přehled v účtu Fakturo s červeným upozorněním 2 faktury jsou po splatnosti a kartou Čeká na platbu 42 250 Kč',
      caption: 'Přehled po přihlášení hlásí faktury po splatnosti hned nahoře.',
    },
    {
      t: 'figure',
      src: '/screenshots/upominky/faktury-po-splatnosti.webp',
      width: 1600,
      height: 561,
      alt: 'Seznam faktur ve Fakturu s filtrem Po splatnosti: dvě faktury, Pekárna Zlatý klas 7 600 Kč se splatností 19. 11. 2026 a Fitness Rovnováha 9 800 Kč se splatností 13. 11. 2026, dohromady 17 400 Kč',
      caption: 'Seznam faktur po splatnosti s daty splatnosti. Hodí se jako podklad k výzvě před žalobou.',
    },
    { t: 'h2', text: 'Kdy je dlužník v prodlení a co můžeš účtovat' },
    {
      t: 'p',
      text: 'Klient je v prodlení den po splatnosti, pokud fakturu nezaplatil a ty jsi splnil, co jsi slíbil. Úrok z prodlení upravuje nařízení vlády č. 351/2013 Sb. § 2. Roční sazba je dvoutýdenní repo sazba ČNB k prvnímu dni pololetí, v němž prodlení začalo, plus osm procentních bodů. Další změna repo sazby už tohle konkrétní prodlení nemění.',
    },
    {
      t: 'p',
      text: 'Ve druhém pololetí 2026 je sazba **11,75 % ročně**, protože k 1. červenci 2026 byla repo sazba 3,75 %. Od 6. listopadu 2026 ČNB repo zvedla na 4,00 %. Na pohledávky s prodlením od 1. července do 31. prosince 2026 to nemá vliv. Pro prodlení, které začne v prvním pololetí 2027, rozhoduje sazba k 1. lednu 2027.',
    },
    {
      t: 'p',
      text: 'Mezi podnikateli můžeš podle § 3 téhož nařízení chtít paušál 1 200 Kč. U soukromé osoby tenhle paušál neplatí. Úrok i paušál spočítáš v kalkulačce níže a v článku [splatnost faktury](/blog/splatnost-faktury).',
    },
    { t: 'tool', id: 'late-payment' },
    { t: 'h2', text: 'Promlčení' },
    {
      t: 'p',
      text: 'Obecná lhůta je tři roky (§ 629 občanského zákoníku). Začíná dnem, kdy právo mohlo být uplatněno poprvé (§ 619). U splatné faktury je to typicky den po splatnosti. Promlčením dluh nezaniká. Dlužník ale může vznést námitku promlčení a soud ti pak pohledávku nepřizná.',
    },
    {
      t: 'p',
      text: 'Lhůtu zastaví nebo přeruší podání žaloby a také uznání dluhu, například písemné potvrzení zůstatku (§ 648, § 2053 a 2054 občanského zákoníku). Obyčejný e-mail s upomínkou k tomu nestačí.',
    },
    { t: 'h2', text: 'Výzva před žalobou' },
    {
      t: 'p',
      text: 'Podle § 142a občanského soudního řádu ji musíš dlužníkovi odeslat nejméně sedm dní před podáním žaloby. Jinak ti soud nemusí přiznat náhradu nákladů řízení. Pošli ji doporučeně s dodejkou, nebo do datové schránky, ať máš doklad o doručení.',
    },
    {
      t: 'p',
      text: 'Ve výzvě uveď číslo faktury, dlužnou částku, původní splatnost, účet a variabilní symbol, novou lhůtu k zaplacení, upozornění na úrok z prodlení a na to, že jinak podáš návrh k soudu. Vzor textu je v článku o [upomínce nezaplacené faktury](/blog/upominka-nezaplacena-faktura).',
    },
    { t: 'h2', text: 'Elektronický platební rozkaz' },
    {
      t: 'p',
      text: 'Když je pohledávka jistá a doložíš ji listinami, můžeš podat návrh na elektronický platební rozkaz (§ 172 až 174a občanského soudního řádu). Podává se přes formulář na justice.cz. Dlužník má patnáct dní na zaplacení, nebo na podání odporu. Když odpor nepodá, rozkaz se stane vykonatelným a máš exekuční titul.',
    },
    {
      t: 'p',
      text: 'Když nárok z listin není jasný, nebo dlužník sporuje, co se stalo, soud rozkaz nevydá a řízení pokračuje jako běžná žaloba. Pak se poplatek doplatí do výše poplatku za žalobu.',
    },
    { t: 'h2', text: 'Soudní poplatky' },
    {
      t: 'p',
      text: 'Sazebník je v zákoně č. 549/1991 Sb. Za žalobu o peněžité plnění zaplatíš **1 000 Kč**, pokud jde o částku do 20 000 Kč, a **5 %** z částky, pokud je vyšší (položka 1). Za návrh na elektronický platební rozkaz je poplatek **400 Kč** do 10 000 Kč, **800 Kč** od 10 000 Kč do 20 000 Kč a **4 %** z částky nad 20 000 Kč (položka 2). Poplatek se platí předem. Když soud rozkaz nevydá a pokračuje v řízení, rozdíl doplatíš.',
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'p',
      text: 'Petr Malý, grafik, vystavil firmě Orbis Design s.r.o. fakturu na **48 400 Kč** (40 000 Kč plus 21 % DPH) se splatností 15. září 2026. Od 16. září je dlužník v prodlení, ve druhém pololetí 2026 se proto počítá úrok 11,75 % ročně. Z 48 400 Kč je to zhruba **15,58 Kč za den**. Petr může chtít i paušál 1 200 Kč, protože jde o vztah mezi podnikateli. U návrhu na elektronický platební rozkaz by soudní poplatek byl **1 936 Kč**, tedy 4 % z dlužné částky.',
    },
    { t: 'h2', text: 'Plátci DPH a nedobytná pohledávka' },
    {
      t: 'p',
      text: 'Plátce může v některých případech opravit základ daně u nedobytné pohledávky (§ 46 zákona o DPH). U pohledávky do 10 000 Kč včetně DPH stačí, když dlužníka alespoň dvakrát písemně vyzveš, pohledávka je nejméně šest měsíců po splatnosti a souhrn takových oprav u jednoho dlužníka za kalendářní rok nepřesáhne 20 000 Kč včetně daně (§ 46 odst. 1 písm. i). Ostatní důvody, třeba exekuce nebo insolvence, mají vlastní podmínky. Tuhle opravu si před podáním přiznání nech zkontrolovat účetní. [Opravný daňový doklad](/blog/opravny-danovy-doklad-dobropis) popisuje samostatný článek.',
    },
    { t: 'h2', text: 'Časté chyby' },
    {
      t: 'p',
      text: 'Čekat, až se pohledávka přiblíží k promlčení. Poslat jen e-mail bez doložitelného doručení a hned žalovat. Vystavit fakturu bez smlouvy nebo objednávky, a pak nemít čím návrh doložit. Neúčtovat úrok, i když na něj máš nárok. A myslet si, že pouhá upomínka promlčení zastaví.',
    },
    { t: 'h2', text: 'Jak se tomu vyhnout' },
    {
      t: 'p',
      text: 'U větší zakázky chtěj zálohu, splatnost drž kratší a upomínky posílej včas. [Zálohovou fakturu](/blog/zalohova-faktura-nebo-danovy-doklad) popisuje samostatný článek.',
    },
    {
      t: 'faq',
      items: [
        {
          q: 'Za jak dlouho se promlčí faktura?',
          a: 'Obecně se pohledávka z faktury promlčí za tři roky ode dne, kdy právo mohlo být uplatněno poprvé; u splatné faktury typicky ode dne po splatnosti, podle občanského zákoníku. Promlčením dluh nezaniká, dlužník ale může vznést námitku promlčení a soud ti pak pohledávku nepřizná. Lhůtu proto hlídej dřív, než začneš řešit žalobu.',
        },
        {
          q: 'Musím platit soudní poplatek předem?',
          a: 'Ano, soudní poplatek se platí předem. U elektronického platebního rozkazu nad 20 000 Kč je to 4 % z vymáhané částky, u žaloby nad 20 000 Kč 5 %. U částek do 20 000 Kč platí pevné částky ze sazebníku soudních poplatků. Bez včasné výzvy podle § 142a občanského soudního řádu ti soud nemusí přiznat náhradu nákladů řízení.',
        },
        {
          q: 'Co když dlužník nemá majetek?',
          a: 'I s vykonatelným platebním rozkazem nebo rozsudkem může exekuce skončit pro nemajetnost. Titul tím nezaniká, ale vymožení peněz není jisté. Než podáš návrh, zvaž výši pohledávky, odhadovaný majetek dlužníka a náklady řízení. Článek popisuje postup, nenahrazuje ale právní radu v konkrétním sporu.',
        },
        {
          q: 'Mohu účtovat úrok i bez smlouvy?',
          a: 'Ano. Zákonný úrok z prodlení vzniká ze zákona od prvního dne po splatnosti, nemusíš ho mít ve smlouvě. Spočítá se z dvoutýdenní repo sazby ČNB k prvnímu dni pololetí plus osm procentních bodů, podle nařízení vlády č. 351/2013 Sb. Jinou sazbu lze sjednat, pokud je ujednání platné. Mezi podnikateli lze požadovat i paušál nejméně 1 200 Kč.',
        },
        {
          q: 'Kdy poslat výzvu před žalobou?',
          a: 'Předžalobní výzvu musíš odeslat nejméně 7 dní před podáním žaloby, podle § 142a občanského soudního řádu, jinak ti soud nemusí přiznat náhradu nákladů řízení. Hodí se ji poslat doporučeně nebo do datové schránky a uvést částku, číslo faktury a lhůtu k úhradě. Vzor výzvy je v článku o upomínce nezaplacené faktury.',
        },
      ],
    },
    {
      t: 'tip',
      title: 'Upomínky a úrok ve Fakturu',
      text: 'Nastav ve Fakturu automatické upomínky a sleduj úrok z prodlení u každé faktury po splatnosti. [Začni zdarma](/sign-up), v [plánu Pro](/cenik) se upomínky posílají samy.',
    },
  ],
  sources: [
    {
      ...CIVIL_CODE,
      detail: '§ 619: počátek promlčecí lhůty. § 629: obecná tříletá lhůta. § 648 a § 2053–2054: uznání dluhu a důsledky pro promlčení.',
      checked: '2026-11-29',
    },
    {
      title: 'Zákon č. 99/1963 Sb., občanský soudní řád',
      url: 'https://www.zakonyprolidi.cz/cs/1963-99',
      detail: '§ 142a: výzva k plnění před podáním žaloby. § 172–174a: platební rozkaz a elektronický platební rozkaz.',
      checked: '2026-11-29',
    },
    {
      title: 'Zákon č. 549/1991 Sb., o soudních poplatcích',
      url: 'https://www.zakonyprolidi.cz/cs/1991-549',
      detail: 'Položka 1: poplatek za žalobu o peněžité plnění (1 000 Kč do 20 000 Kč, nad to 5 %). Položka 2: návrh na elektronický platební rozkaz (400 / 800 Kč, nad 20 000 Kč 4 %).',
      checked: '2026-11-29',
    },
    { ...LATE_PAYMENT_DECREE, checked: '2026-11-29' },
    { ...LATE_PAYMENT_INTEREST, checked: '2026-11-29' },
    { ...REPO_RATE_HISTORY, checked: '2026-11-29' },
    {
      ...VAT_ACT,
      detail: '§ 46: oprava základu daně v případě nedobytné pohledávky, včetně pohledávek do 10 000 Kč včetně daně podle odstavce 1 písm. i).',
      checked: '2026-11-29',
    },
  ],
}
