import type { Post } from '../types'

export const elektronickaFaktura: Post = {
  slug: 'elektronicka-faktura-isdoc',
  title: 'Elektronická faktura ISDOC a kdy ji potřebuješ',
  seoTitle: 'Elektronická faktura a ISDOC: co to je, změny 2030 – Fakturo',
  description:
    'Je faktura v PDF elektronická faktura? Co je ISDOC, Peppol a norma EN 16931, kdy e-fakturu vyžaduje stát a co pro OSVČ znamená evropská reforma ViDA od roku 2030.',
  answer:
    'Podle zákona o DPH je elektronická faktura doklad vystavený a obdržený elektronicky. PDF poslané e-mailem je platná faktura, pokud s tím odběratel souhlasí, a souhlas může být i tichý. ISDOC je český XML formát strukturované e-faktury, který načte většina českých účetních programů.',
  category: 'Základy fakturace',
  published: '2026-10-13',
  related: ['nalezitosti-faktury', 'faktura-do-zahranici', 'fakturacni-program-pro-osvc'],
  blocks: [
    {
      t: 'p',
      text: 'O elektronické fakturaci se mluví čím dál víc a EU ji postupně zavádí jako povinnost. Neznamená to ale, že tvoje faktury v PDF přestanou platit. Tady je přehled, co dnes platí a co se chystá.',
    },
    { t: 'h2', text: 'Faktura v PDF je elektronická faktura' },
    {
      t: 'p',
      text: 'Podle zákona o DPH je elektronická faktura každý doklad, který vystavíš a odběratel obdrží v elektronické podobě. **PDF poslané e-mailem tedy elektronickou fakturou je**, pokud s tím odběratel souhlasí. Souhlas nemusí být písemný, stačí, že fakturu přijme a zaplatí. Musí být zaručená věrohodnost původu, neporušenost obsahu a čitelnost, což u běžné PDF faktury z fakturačního programu splníš. Razítko ani podpis potřeba nejsou.',
    },
    { t: 'h2', text: 'Strukturovaná e-faktura' },
    {
      t: 'p',
      text: 'Když se mluví o e-fakturaci, většinou se myslí **strukturovaná faktura**. Je to datový soubor ve formátu XML, který přečte účetní program bez přepisování. Člověk ho většinou nevidí, posílá se spolu s PDF nebo místo něj.',
    },
    {
      t: 'ul',
      items: [
        '**ISDOC** – český formát, který načtou Pohoda, Money, ABRA a většina českých účetních programů',
        '**EN 16931** – evropská norma, která určuje, jaké údaje má strukturovaná faktura obsahovat',
        '**UBL a Peppol** – mezinárodní formát a síť pro výměnu e-faktur mezi firmami a úřady v různých zemích',
      ],
    },
    { t: 'h2', text: 'Kdy e-fakturu vyžaduje stát' },
    {
      t: 'p',
      text: 'Úřady a další veřejní zadavatelé v celé EU musejí od let 2019 a 2020 umět přijmout strukturovanou e-fakturu podle normy EN 16931. Pokud dodáváš státu, kraji nebo obci, můžou ji po tobě chtít. Mezi firmami a OSVČ v Česku je strukturovaná e-faktura zatím dobrovolná a stačí PDF.',
    },
    { t: 'h2', text: 'Co přinese reforma ViDA' },
    {
      t: 'p',
      text: 'EU v roce 2025 schválila balíček **ViDA** (DPH v digitální éře). Od **1. července 2030** budou faktury mezi plátci DPH v různých státech EU povinně strukturované elektronické a jejich údaje se budou do několika dnů hlásit finanční správě. Státy mohou povinnou e-fakturaci zavést i pro domácí obchody. Česko k říjnu 2026 termín pro tuzemské faktury nestanovilo.',
    },
    {
      t: 'p',
      text: 'Pro OSVČ, která fakturuje jen v Česku, se tedy zatím nic nemění. Pokud ale fakturuješ firmám v jiných státech EU, vyplatí se mít fakturační program, který strukturované formáty umí už teď.',
    },
    { t: 'h2', text: 'K čemu je ISDOC už dnes' },
    {
      t: 'ul',
      items: [
        '**Pro účetní** – faktury za celý rok načte do účetního programu bez přepisování',
        '**Pro přechod mezi programy** – faktury a klienty si přeneseš z jednoho fakturačního nástroje do druhého',
        '**Pro velké odběratele** – některé firmy přijímají faktury rovnou v ISDOC, aby je nemusely přepisovat',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Je faktura v PDF elektronická faktura?', a: 'Ano. Podle zákona o DPH je elektronická faktura doklad vystavený a obdržený elektronicky. PDF poslané e-mailem je platná faktura, pokud s tím odběratel souhlasí.' },
        { q: 'Co je ISDOC?', a: 'Český formát strukturované elektronické faktury v XML. Načte ho většina českých účetních programů, takže se faktury nemusí přepisovat.' },
        { q: 'Musí OSVČ posílat faktury ve formátu ISDOC?', a: 'Zatím ne. Mezi podnikateli v Česku stačí PDF. Strukturovanou fakturu si můžou vyžádat úřady a veřejní zadavatelé, případně velcí odběratelé.' },
        { q: 'Kdy bude elektronická fakturace povinná?', a: 'Pro faktury mezi plátci DPH v různých státech EU od 1. července 2030. Pro faktury v rámci Česka termín zatím stanovený není.' },
        { q: 'Co je Peppol?', a: 'Mezinárodní síť a soubor pravidel pro posílání e-faktur mezi firmami a úřady. Faktury v ní mají formát UBL podle evropské normy EN 16931.' },
      ],
    },
    {
      t: 'tip',
      title: 'ISDOC a UBL z Fakturu',
      text: 'V [plánu Start](/cenik) exportuješ faktury za celý rok ve formátu ISDOC, UBL (Peppol), pro Pohodu, Xero nebo QuickBooks. Účetní si je navíc může stáhnout sama přes odkaz pro účetní. Co soubory opravdu obsahují, je na stránce [export faktur do Pohody a ISDOC](/export-faktur-do-pohody). [Založ účet zdarma](/sign-up) a podívej se na [funkce](/funkce).',
    },
  ],
}
