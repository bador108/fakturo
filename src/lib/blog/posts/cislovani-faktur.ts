import type { Post } from '../types'

export const cislovaniFaktur: Post = {
  slug: 'cislovani-faktur',
  title: 'Číslování faktur a jak nastavit číselnou řadu',
  seoTitle: 'Číslování faktur: pravidla, číselná řada a vzory formátů – Fakturo',
  description:
    'Jak číslovat faktury, jaký formát čísla zvolit, jestli smí být v řadě mezera, jak číslovat zálohy a dobropisy a jak to souvisí s variabilním symbolem.',
  answer:
    'Daňový doklad musí mít evidenční číslo, které ho jednoznačně identifikuje. Plátce DPH může mít jednu nebo více číselných řad, neplátci formát zákon nepředepisuje, ale číslo musí být jedinečné. Zákon výslovně nepožaduje řadu bez mezer, vystavenou fakturu se ale nemaže a mezera se při kontrole musí vysvětlit.',
  category: 'Základy fakturace',
  published: '2026-10-13',
  related: ['jak-vystavit-fakturu', 'nalezitosti-faktury', 'qr-platba-na-fakture'],
  blocks: [
    {
      t: 'p',
      text: 'Číslo faktury vypadá jako drobnost, ale podle něj ty, klient i účetní fakturu dohledáte, spárujete s platbou a zaúčtujete. Když se dvě faktury jmenují stejně nebo v řadě chybí čísla, při kontrole to vzbudí otázky.',
    },
    { t: 'h2', text: 'Co říká zákon' },
    {
      t: 'p',
      text: 'Zákon o DPH chce, aby měl daňový doklad **evidenční číslo**, které ho jednoznačně identifikuje. Plátce může mít jednu nebo více číselných řad. Neplátci formát čísla zákon nepředepisuje, ale číslo musí být jedinečné, aby šly doklady v daňové evidenci dohledat.',
    },
    { t: 'h2', text: 'Musí čísla jít po sobě?' },
    {
      t: 'p',
      text: 'Zákon výslovně nepožaduje řadu bez mezer, ale v praxi se drží průběžná řada a mezery při kontrole vzbuzují podezření, že nějaký příjem chybí. Vystavenou fakturu proto nemaž, ani když se zakázka zruší. Místo toho ji stornuj [opravným dokladem nebo dobropisem](/blog/opravny-danovy-doklad-dobropis) a řada zůstane celá.',
    },
    { t: 'h2', text: 'Oblíbené formáty čísla faktury' },
    {
      t: 'ul',
      items: [
        '**20260001** – rok a pořadí. Nejčastější volba, vejde se do variabilního symbolu a hned poznáš, z jakého roku faktura je',
        '**260001** – kratší varianta s dvoumístným rokem',
        '**2026001** – rok a trojmístné pořadí, stačí do tisíce faktur ročně',
        '**2026-001 nebo 2026/001** – dobře se čte, ale pomlčka a lomítko nejdou do variabilního symbolu',
        '**FV2026001** – předpona podle typu dokladu, třeba FV pro vydané faktury. Písmena ve variabilním symbolu také být nemůžou',
      ],
    },
    { t: 'h2', text: 'Číslo faktury a variabilní symbol' },
    {
      t: 'p',
      text: 'Nejjednodušší je použít číslo faktury zároveň jako variabilní symbol. Ten může mít **nejvýš 10 číslic a žádná písmena**, proto se vyplatí formát jen z číslic. Klient pak platbu nepřiřadí k jiné faktuře a ty ji ve výpisu hned poznáš. S [QR platbou](/blog/qr-platba-na-fakture) se symbol do příkazu doplní sám.',
    },
    { t: 'h2', text: 'Více číselných řad' },
    {
      t: 'p',
      text: 'Samostatné řady se hodí pro různé typy dokladů. Běžné je mít jednu řadu pro faktury, druhou pro [zálohové faktury](/blog/zalohova-faktura-nebo-danovy-doklad) a třetí pro dobropisy, například 20260001, 30260001 a 90260001. Čísla v různých řadách se nesmějí překrývat, ať zůstane každý doklad jedinečný.',
    },
    { t: 'h2', text: 'Nový rok a nová řada' },
    {
      t: 'p',
      text: 'Začít v lednu novou řadu, třeba 20270001, zákon nevyžaduje, ale je to přehledné. Pokud rok v čísle nemáš, prostě pokračuješ dál. Hlavně neměň formát uprostřed roku, účetní by ti nepoděkovala.',
    },
    { t: 'h2', text: 'Když se číslo splete' },
    {
      t: 'p',
      text: 'Dokud je faktura jen koncept a nikomu jsi ji neposlal, klidně číslo oprav. Vystavenou a odeslanou fakturu už nepřečíslovávej. Pokud vznikla duplicita, jednu z faktur stornuj a vystav novou s dalším volným číslem.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Musí být v čísle faktury rok?', a: 'Nemusí. Rok v čísle je jen zvyk, který usnadní orientaci a začátek nové řady v lednu.' },
        { q: 'Může být v číselné řadě faktur mezera?', a: 'Zákon výslovně řadu bez mezer nepožaduje, ale při kontrole budeš muset mezeru vysvětlit. Vystavené faktury proto nemaž, ale stornuj je opravným dokladem.' },
        { q: 'Můžou mít dvě faktury stejné číslo?', a: 'Ne. Každý doklad musí mít jedinečné číslo. Pokud se to stane, jednu fakturu stornuj a vystav novou s dalším číslem.' },
        { q: 'Jak číslovat zálohové faktury?', a: 'Nejlépe v samostatné řadě, která se nepřekrývá s fakturami, například 30260001. Zálohová faktura není daňový doklad, ale číslo potřebuje kvůli párování platby.' },
        { q: 'Kolik číslic může mít variabilní symbol?', a: 'Nejvýš 10 a jen číslice. Číslo faktury s písmeny, pomlčkou nebo lomítkem proto jako variabilní symbol použít nejde.' },
      ],
    },
    {
      t: 'tip',
      title: 'Čísla přiděluje Fakturo',
      text: 'Fakturo vezme číslo tvé poslední faktury a zvýší ho o jedna, ať používáš jakýkoli formát. Variabilní symbol se doplní sám. Vyzkoušej to v [generátoru faktur](/faktura-online-zdarma) nebo si [založ účet zdarma](/sign-up).',
    },
  ],
}
