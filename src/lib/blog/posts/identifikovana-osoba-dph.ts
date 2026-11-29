import type { Post } from '../types'
import { FLAT_TAX_2026, VAT_ACT, VAT_IDENTIFICATION_DEADLINE, VIES_CHECK } from '../sources'

// Text je návrh k lidské kontrole řádek po řádku. Před zveřejněním ho musí zkontrolovat účetní.
export const identifikovanaOsobaDph: Post = {
  slug: 'identifikovana-osoba-dph',
  title: 'Identifikovaná osoba k DPH: kdy se jí neplátce stane',
  seoTitle: 'Identifikovaná osoba k DPH: kdy vznikne a co dělat',
  description:
    'Kdy se neplátce stane identifikovanou osobou k DPH, jak se registrovat do 15 dnů, do kdy podat přiznání, jak přepočítat cizí měnu a proč z paušální daně kvůli tomu nevypadáváš.',
  answer:
    'Neplátce se stává identifikovanou osobou, když přijme službu s místem plnění v Česku od osoby neusazené v tuzemsku, nebo pořídí z EU zboží, které je předmětem daně. Přihlášku podá do 15 dnů. Přiznání k DPH podává do 25 dnů po skončení měsíce, ve kterém mu vznikla povinnost daň přiznat, a odpočet nemá.',
  category: 'DPH',
  published: '2026-11-29',
  related: ['kdy-se-stat-platcem-dph', 'faktura-do-zahranici', 'pausalni-dan-2026'],
  blocks: [
    {
      t: 'p',
      text: 'Neplátce DPH se stává identifikovanou osobou ve chvíli, kdy přijme určitou službu ze zahraničí s místem plnění v Česku, nebo pořídí z EU zboží, které je předmětem daně. Typický případ je reklama od Google Ireland nebo Meta, předplatné zahraničního softwaru, hosting. Přihlášku musí podat do 15 dnů. Plátcem DPH se tím nestává a tuzemským klientům dál fakturuje bez daně.',
    },
    { t: 'h2', text: 'Kdo a kdy se identifikovanou osobou stane' },
    {
      t: 'p',
      text: 'Podle § 6h zákona o DPH je neplátce se sídlem nebo provozovnou v Česku identifikovanou osobou ode dne, kdy přijme zdanitelné plnění s místem plnění v tuzemsku od osoby neusazené v Česku, nebo ode dne, kdy na takové plnění zaplatí zálohu, ze které vznikne povinnost přiznat daň. Platí to u služby, u zboží s instalací nebo montáží a u dodání soustavami nebo sítěmi. Rozhoduje dřívější z těch dvou dnů.',
    },
    {
      t: 'p',
      text: 'Proto stačí jedna faktura za Google Ads. Dodavatel je irská společnost, služba se využívá v Česku a ty nejsi plátce. Od toho dne už nejsi „jen neplátce“.',
    },
    {
      t: 'p',
      text: 'Jiný důvod je pořízení zboží z jiného členského státu, které je předmětem daně (§ 6g). Tady pozor na limit. Pokud celková hodnota pořízeného zboží v daném ani předchozím kalendářním roce nepřekročí **326 000 Kč**, může jít podle § 2a odst. 2 o plnění, které předmětem daně není. Pak se z něj identifikovaná osoba podle § 6g nestane. Z limitu se vyjímají například nový dopravní prostředek a zboží se spotřební daní a podmínky vynětí jsou v zákoně úzce popsané. U konkrétního nákupu to ověř s účetní. Dobrovolně se k režimu můžeš přihlásit i předem (§ 6k a § 6l).',
    },
    {
      t: 'p',
      text: 'Ještě jeden častý případ je opačný směr: když ty jako neplátce poskytneš službu firmě v jiném státě EU. Tím se také stáváš identifikovanou osobou (§ 6i). To popisuje článek [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    { t: 'h2', text: 'Registrace do 15 dnů' },
    {
      t: 'p',
      text: 'Přihlášku k registraci identifikované osoby musíš podat do 15 dnů ode dne, ve kterém ses jí stal (§ 97). Podává se elektronicky. Lhůta je krátká, proto ji nenechávej na konec měsíce, ve kterém ti přišla první faktura z Irska.',
    },
    { t: 'h2', text: 'Co musí identifikovaná osoba dělat' },
    {
      t: 'p',
      text: 'Zdaňovacím obdobím je kalendářní měsíc (§ 99). Daňové přiznání podáváš do 25 dnů po skončení měsíce, ve kterém ti vznikla povinnost přiznat daň. Ta lhůta je v § 136 odst. 4 daňového řádu, protože zdaňovací období je kratší než rok, a nelze ji prodloužit. Ve stejné lhůtě daň i zaplatíš. Za měsíce, kdy ti povinnost přiznat daň nevznikla, přiznání nepodáváš a finančnímu úřadu to ani neoznamuješ (§ 101 odst. 5). Přiznání se podává jen elektronicky (§ 101a).',
    },
    {
      t: 'p',
      text: 'Daň si spočítáš sám z přijatého plnění, typicky 21 %. Nárok na odpočet identifikovaná osoba nemá. Nejsi plátce, takže si DPH z nákupu, a ani z tuzemských dokladů, neodečteš. Částka, kterou odvedeš, je čistý náklad. Sazbu si můžeš ověřit na [kalkulačce DPH](/kalkulacka-dph).',
    },
    {
      t: 'p',
      text: 'Souhrnné hlášení podává identifikovaná osoba do 25 dnů po skončení měsíce, ve kterém uskutečnila plnění (§ 102 odst. 5), ale jen v případech, které zákon vypočítává. Typicky když ty poskytneš službu osobě registrované k dani v jiném členském státě. Když jen přijímáš reklamu od Googlu, souhrnné hlášení z toho samo o sobě neplyne. Kontrolní hlášení podávají plátci, identifikovaná osoba ho z tohoto titulu nepodává.',
    },
    { t: 'h2', text: 'Identifikovaná osoba není plátce' },
    {
      t: 'p',
      text: 'Plátce účtuje DPH na tuzemských fakturách a smí si, při splnění podmínek, uplatnit odpočet. Identifikovaná osoba tuzemským zákazníkům DPH neúčtuje, odpočet nemá a řeší jen vybrané přeshraniční situace. Není to ani ten případ, kdy neplátce omylem napíše daň na doklad a musí ji přiznat. To je jednorázová povinnost, ne registrace identifikované osoby. Rozdíl mezi plátcem a neplátcem při vystavování faktur je v článku [kdy se stát plátcem DPH](/blog/kdy-se-stat-platcem-dph).',
    },
    { t: 'h2', text: 'Paušální daň a identifikovaná osoba' },
    {
      t: 'p',
      text: 'Do paušálního režimu nesmí plátce DPH. Identifikovaná osoba ano. Zákon o daních z příjmů to říká výslovně v § 7a odst. 1 písm. c): poplatník nesmí být plátcem ani mít jinou registrační povinnost k DPH, s výjimkou registrační povinnosti identifikované osoby. Můžeš tedy zůstat v paušálu, odvést DPH z reklamy na Googlu a dál nepodávat přiznání k dani z příjmů. Podmínky paušálu v roce 2026 jsou v článku [paušální daň 2026](/blog/pausalni-dan-2026).',
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'p',
      text: 'Klára Horáková, fotografka a neplátce, zaplatí Google Ireland za reklamu 12 000 Kč bez DPH. Jako identifikovaná osoba přizná 21 %, tedy **2 520 Kč**, a zaplatí je finanční správě. Odpočet nemá, takže 2 520 Kč je náklad navíc. Stejnou částku si může spočítat i na [kalkulačce DPH](/kalkulacka-dph).',
    },
    {
      t: 'p',
      text: 'Kdyby faktura přišla v eurech, přepočte ji na koruny kurzem platným ke dni, kdy jí vznikla povinnost daň přiznat. Podle § 4 odst. 8 zákona o DPH to může být kurz devizového trhu ČNB, nebo referenční kurz ECB. U jiné měny než euro se přes euro přepočte. Pravidlo v odstavci 5, které se objevuje ve starších textech, zákon po novele posunul do odstavce 8. Kurz k datu vystavení dokladu, pokud povinnost vznikla jiný den, nepoužívej automaticky.',
    },
    { t: 'h2', text: 'Ověření dodavatele ve VIES' },
    {
      t: 'p',
      text: 'Než zahraničnímu dodavateli zaplatíš, ověř jeho DIČ v systému VIES. Ve Fakturu to uděláš přímo u kontaktu, funkce je i v tarifu zdarma. Výsledek si ulož. Neplatné DIČ ještě nemusí znamenat, že firma neexistuje, ale je to signál, ať si vyžádáš vysvětlení.',
    },
    { t: 'h2', text: 'Časté chyby' },
    {
      t: 'ul',
      items: [
        'Nepodat přihlášku do 15 dnů a čekat, až to nějak vyřeší účetní v lednu',
        'Zapomenout na přiznání za měsíc, ve kterém reklama probíhala',
        'Myslet si, že odpočet z té daně existuje',
        'Splést si identifikovanou osobu s plátcovstvím, nebo naopak zůstat v domnění, že neplátce nemusí z irské faktury řešit nic',
      ],
    },
    {
      t: 'faq',
      items: [
        {
          q: 'Stanu se plátcem DPH, když si koupím reklamu na Googlu?',
          a: 'Ne. Staneš se identifikovanou osobou. Tuzemským klientům dál fakturuješ bez DPH a odpočet nemáš.',
        },
        {
          q: 'Do kdy podat přiznání k DPH jako identifikovaná osoba?',
          a: 'Do 25 dnů po skončení kalendářního měsíce, ve kterém ti vznikla povinnost daň přiznat. Za prázdné měsíce přiznání nepodáváš. Lhůtu nelze prodloužit.',
        },
        {
          q: 'Mohu zůstat v paušální dani?',
          a: 'Ano, pokud splníš ostatní podmínky paušálního režimu. Samotná registrace identifikované osoby z paušálu nevyřazuje.',
        },
        {
          q: 'Jak přepočítat fakturu v eurech?',
          a: 'Kurzem ČNB nebo ECB ke dni vzniku povinnosti přiznat daň, podle § 4 odst. 8 zákona o DPH. Výsledek zaokrouhli podle pravidel pro základ daně a daň samu.',
        },
        {
          q: 'Musím podávat souhrnné hlášení, když jen nakupuji reklamu?',
          a: 'Samotný nákup reklamy od zahraničního dodavatele souhrnné hlášení obvykle nezakládá. Souhrnné hlášení řešíš, když ty poskytneš službu firmě v jiném státě EU, nebo v dalších případech uvedených v § 102.',
        },
      ],
    },
    {
      t: 'tip',
      title: 'Ověření DIČ ve VIES',
      text: 'Před platbou zahraničnímu dodavateli si ve Fakturu ověř jeho DIČ ve VIES. Funkce je i v tarifu zdarma. [Založ účet](/sign-up) a fakturu od zahraničního dodavatele si ulož k výdajům, ať ji máš po ruce k přiznání.',
    },
  ],
  sources: [
    {
      ...VAT_ACT,
      detail: '§ 2a odst. 2: vynětí pořízení zboží z EU do 326 000 Kč z předmětu daně. § 4 odst. 8: přepočet cizí měny kurzem ČNB nebo ECB ke dni vzniku povinnosti přiznat daň. § 6g–6l: vznik identifikované osoby. § 97: přihláška do 15 dnů. § 99: zdaňovací období je kalendářní měsíc. § 101 a § 101a: přiznání a elektronické podání. § 102 odst. 5: souhrnné hlášení identifikované osoby.',
      checked: '2026-11-29',
    },
    {
      title: 'Zákon č. 280/2009 Sb., daňový řád',
      url: 'https://www.zakonyprolidi.cz/cs/2009-280',
      detail: '§ 136 odst. 4: je-li zdaňovací období kratší než rok, podává se přiznání do 25 dnů po jeho uplynutí a lhůtu nelze prodloužit. § 135 odst. 3: splatnost daně ve lhůtě pro podání přiznání.',
      checked: '2026-11-29',
    },
    {
      title: 'Zákon č. 586/1992 Sb., o daních z příjmů',
      url: 'https://www.zakonyprolidi.cz/cs/1992-586',
      detail: '§ 7a odst. 1 písm. c): poplatník v paušálním režimu smí mít registrační povinnost identifikované osoby.',
      checked: '2026-11-29',
    },
    { ...VAT_IDENTIFICATION_DEADLINE, checked: '2026-11-29' },
    { ...VIES_CHECK, checked: '2026-11-29' },
    { ...FLAT_TAX_2026, checked: '2026-11-29' },
  ],
}
