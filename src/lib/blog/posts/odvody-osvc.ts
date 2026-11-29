import type { Post } from '../types'
import { TAX_RECORDS } from '../sources'

// Text je návrh k lidské kontrole řádek po řádku. Před zveřejněním ho musí zkontrolovat účetní. Čísla jsou sladěná s src/lib/taxEstimate.ts.
export const odvodyOsvc: Post = {
  slug: 'odvody-osvc',
  title: 'Odvody OSVČ v roce 2026: kolik platit na sociální a zdravotní pojištění',
  seoTitle: 'Odvody OSVČ 2026: zálohy na sociální a zdravotní',
  description:
    'Kolik platí OSVČ na sociální a zdravotní pojištění v roce 2026: minimální zálohy, výpočet z vyměřovacího základu, hlavní a vedlejší činnost, začínající OSVČ a splatnosti.',
  answer:
    'OSVČ v hlavní činnosti platí sociální pojištění 29,2 % z vyměřovacího základu (55 % zisku) a zdravotní 13,5 % z vyměřovacího základu (50 % zisku), vždy nejméně v minimální výši. Minimální záloha na sociální je 5 720 Kč od ledna do června 2026 a 5 005 Kč od 1. července, zdravotní 3 306 Kč po celý rok.',
  category: 'Daně a odvody',
  published: '2026-11-29',
  related: ['pausalni-dan-2026', 'vydaje-osvc-a-uctenky', 'danova-evidence-osvc'],
  blocks: [
    {
      t: 'p',
      text: 'Paušální daň spojuje daň i odvody do jedné platby. Tenhle článek je o běžném režimu: zálohy na sociální a zdravotní pojištění, minima a to, jak se z nich po konci roku složí konečné pojistné. Částky beru z pravidel, která používá [odhad daní ve Fakturu](/dane) pro rok 2026.',
    },
    { t: 'h2', text: 'Co se platí' },
    {
      t: 'p',
      text: 'OSVČ v hlavní činnosti platí důchodové pojištění, tedy sociální, a zdravotní pojištění. Nemocenské je dobrovolné. Sociální pojistné jde na účet správy sociálního zabezpečení, zdravotní na účet tvé zdravotní pojišťovny.',
    },
    {
      t: 'p',
      text: 'Sociální je **29,2 %** z vyměřovacího základu, ten je **55 % ze zisku**. Zdravotní je **13,5 %** z vyměřovacího základu, ten je **50 % ze zisku**. Když vyjde základ pod minimem, platí se minimum.',
    },
    { t: 'h2', text: 'Hlavní a vedlejší činnost' },
    {
      t: 'p',
      text: 'Vedlejší činnost je typicky podnikání při zaměstnání, studiu, rodičovské nebo důchodu. Sociální pojištění se za rok neplatí, pokud zisk nepřesáhne rozhodnou částku. Pro rok 2026 je to **117 521 Kč**. Po jejím překročení vzniká účast a minimální záloha je **1 574 Kč** měsíčně z minimálního základu 5 387 Kč.',
    },
    {
      t: 'p',
      text: 'U vedlejší činnosti při zaměstnání a u státních pojištěnců se zdravotní pojištění nepočítá z minima, ale jen ze skutečného základu. V hlavní činnosti minimum objít nelze.',
    },
    { t: 'h2', text: 'Minima v roce 2026' },
    {
      t: 'p',
      text: 'U hlavní činnosti je minimální záloha na sociální pojištění **5 720 Kč** měsíčně od ledna do června a **5 005 Kč** od 1. července 2026. Změnu přinesl zákon č. 90/2026 Sb. Konečné roční pojistné se počítá z nového minimálního měsíčního základu **17 139 Kč** za celý rok. Při činnosti po celý rok je minimální sociální pojistné **60 056 Kč**. Kdo celý rok platil minima na zálohách, zaplatí 64 350 Kč (šestkrát 5 720 a šestkrát 5 005). Rozdíl je přeplatek, který se vypořádá po podání přehledu.',
    },
    {
      t: 'p',
      text: 'Minimální záloha na zdravotní pojištění je **3 306 Kč** měsíčně, z minimálního základu 24 483,50 Kč. Dvanáct záloh je 39 672 Kč. Roční minimum, 13,5 % z dvanáctinásobku základu zaokrouhlené nahoru, je **39 664 Kč**. Osm korun rozdílu se objeví po přehledu.',
    },
    { t: 'h2', text: 'Jak se záloha počítá ze zisku' },
    {
      t: 'p',
      text: 'Záloha na další období se stanoví z přehledu za předchozí rok. Ze zisku se spočítá vyměřovací základ a z něj 29,2 %, nebo 13,5 %. Vyjde-li to pod minimem, platíš minimum. Nová částka se posílá od měsíce po podání přehledu.',
    },
    {
      t: 'p',
      text: 'Zisk můžeš snížit skutečnými výdaji, nebo výdajovým paušálem. Jak se liší účtenky a paušál, je v článku [výdaje OSVČ a účtenky](/blog/vydaje-osvc-a-uctenky). Kdo chce vést [daňovou evidenci](/blog/danova-evidence-osvc), najde postup v samostatném článku. Nižší zisk snižuje základ, ale pod minimum v hlavní činnosti se nedostaneš.',
    },
    { t: 'h2', text: 'Splatnost záloh' },
    {
      t: 'p',
      text: 'Záloha na sociální pojištění je splatná od prvního do posledního dne měsíce, za který se platí. Za den platby se považuje připsání na účet správy sociálního zabezpečení, ne odeslání z tvého účtu.',
    },
    {
      t: 'p',
      text: 'Záloha na zdravotní pojištění je splatná od prvního dne měsíce, za který se platí, do osmého dne měsíce následujícího. Za listopad tedy od 1. listopadu do 8. prosince. Připadne-li osmý den na víkend nebo svátek, posouvá se splatnost na nejbližší pracovní den.',
    },
    {
      t: 'p',
      text: 'Doplatek po podání přehledu je u obou pojištění splatný do osmi dnů po dni, ve kterém byl, nebo měl být, přehled podán. Termíny pro rok 2027 ověř až podle pokynů ČSSZ a pojišťovny.',
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'p',
      text: 'Martin Sedláček má volnou živnost v hlavní činnosti. Za rok 2026 má příjmy 600 000 Kč a uplatní výdajový paušál 60 %, zisk je 240 000 Kč.',
    },
    {
      t: 'p',
      text: 'Sociální základ je 55 % ze zisku, 132 000 Kč, tedy 11 000 Kč měsíčně. To je méně než minimum 17 139 Kč, takže platí roční minimum **60 056 Kč**. Zdravotní základ je 50 % ze zisku, 120 000 Kč, tedy 10 000 Kč měsíčně, pod minimem 24 483,50 Kč. Roční zdravotní minimum je **39 664 Kč**. Daň z příjmů se počítá zvlášť, [odhad daní ve Fakturu](/dane) ji k odvodům přičte.',
    },
    { t: 'h2', text: 'Začínající OSVČ' },
    {
      t: 'p',
      text: 'Kdo zahájil samostatnou výdělečnou činnost po 31. prosinci 2024 a v předchozích pěti kalendářních letech ji nevykonával, nemusí v roce zahájení a v roce následujícím platit zálohy na sociální pojištění. Pojistné ale po přehledu doplatí podle skutečného, nebo minimálního základu.',
    },
    {
      t: 'p',
      text: 'Vedle toho platí snížené minimum pro začínající OSVČ, které v předchozích dvaceti letech nepodnikaly. V roce zahájení a ve dvou letech následujících je minimální měsíční základ **12 242 Kč** a záloha, pokud se platí, **3 575 Kč**. Na zdravotní pojištění tahle úleva neplatí. Kdo začíná v hlavní činnosti, platí od prvního měsíce zálohu 3 306 Kč.',
    },
    { t: 'h2', text: 'Časté chyby' },
    {
      t: 'p',
      text: 'Zaměnit zálohu s konečným pojistným. Záloha je jen platba během roku, účet se uzavře až po přehledu. Po podání přehledu si zálohu nenastavit podle nového základu. Zapomenout, že od 1. července 2026 klesla minimální sociální záloha, ale roční minimum se počítá z nového základu za celý rok. Splést si [paušální daň](/blog/pausalni-dan-2026) s odvody v běžném režimu. Paušální daň je jedna platba, která odvody zahrnuje.',
    },
    {
      t: 'faq',
      items: [
        {
          q: 'Kolik je minimální záloha OSVČ v roce 2026?',
          a: 'U hlavní činnosti sociální 5 720 Kč do června a 5 005 Kč od července, zdravotní 3 306 Kč po celý rok. U vedlejší činnosti je sociální minimum 1 574 Kč, a to jen když vznikne účast.',
        },
        {
          q: 'Platí začínající OSVČ sociální zálohy?',
          a: 'Kdo začal po 31. prosinci 2024 a pět let předtím nepodnikal, první dva roky sociální zálohy neplatí. Pojistné se doúčtuje po přehledu. Zdravotní zálohu v hlavní činnosti platí hned.',
        },
        {
          q: 'Kdy zaplatit zálohu na sociální a zdravotní?',
          a: 'Sociální do konce měsíce, za který se platí. Zdravotní do osmého dne následujícího měsíce. Rozhoduje připsání na účet úřadu nebo pojišťovny.',
        },
        {
          q: 'Počítá se pojistné z příjmů, nebo ze zisku?',
          a: 'Ze zisku, tedy z příjmů po výdajích. Sociální z 55 % zisku, zdravotní z 50 % zisku, obojí s minimem v hlavní činnosti.',
        },
        {
          q: 'Co když během roku přejdu z hlavní činnosti na vedlejší?',
          a: 'Změnu ohlas správě sociálního zabezpečení i pojišťovně. Od té chvíle se mění povinnost záloh, výši si nech potvrdit.',
        },
      ],
    },
    {
      t: 'tip',
      title: 'Odhad daní a odvodů',
      text: 'Spočítej si odhad daní a odvodů ve Fakturu podle svých skutečných faktur a výdajů. Nástroj [Odhad daní](/dane) ukáže daň, sociální i zdravotní vedle sebe. Čísla jsou orientační, konečné pojistné určí přehled. [Založ účet zdarma](/sign-up).',
    },
  ],
  sources: [
    {
      title: 'ČSSZ: změna výše minimálních záloh OSVČ a informace k 1. 7. 2026',
      url: 'https://www.cssz.gov.cz/zmena-vyse-minimalnich-zaloh-osvc-v-roce-2024',
      detail: 'Minimální záloha při hlavní činnosti 5 720 Kč do června 2026 a 5 005 Kč od července (zákon č. 90/2026 Sb.). Roční pojistné se počítá z minima 17 139 Kč za celý rok. Začínající OSVČ 12 242 Kč, vedlejší činnost 5 387 Kč, rozhodná částka 117 521 Kč. Splatnost zálohy od prvního do posledního dne měsíce.',
      checked: '2026-11-29',
    },
    {
      title: 'ČSSZ: zálohy na pojistné na důchodové pojištění',
      url: 'https://www.cssz.gov.cz/zalohy-na-pojistne-na-duchodove-pojisteni',
      detail: 'Splatnost zálohy od prvního do posledního dne kalendářního měsíce, za který se platí. Za den platby se považuje připsání na účet správy sociálního zabezpečení.',
      checked: '2026-11-29',
    },
    {
      title: 'VZP: minimální výše záloh a splatnost pojistného OSVČ',
      url: 'https://www.vzp.cz/platci/informace/osvc/osvc-minimalni-vyse-zaloh',
      detail: 'Minimální měsíční základ 24 483,50 Kč, záloha 3 306 Kč. Roční pojistné 39 664 Kč. Záloha je splatná od 1. dne měsíce do 8. dne měsíce následujícího.',
      checked: '2026-11-29',
    },
    {
      title: 'MPSV: sociální pojištění v roce 2026, zálohy začínajících OSVČ',
      url: 'https://mpsv.gov.cz/socialni-pojisteni',
      detail: 'OSVČ, která zahájila činnost po 31. 12. 2024 a v předchozích 5 kalendářních letech ji nevykonávala, neplatí zálohy na důchodové pojištění v roce zahájení a v roce následujícím. Pojistné se doúčtuje po podání přehledu.',
      checked: '2026-11-29',
    },
    TAX_RECORDS,
  ],
}
