import type { Post } from '../types'
import { FLAT_TAX_2026, FLAT_TAX_ENTRY } from '../sources'

export const pausalniDan2026: Post = {
  slug: 'pausalni-dan-2026',
  title: 'Paušální daň 2026 a pro koho se vyplatí',
  seoTitle: 'Paušální daň 2026: 9 162 Kč, pásma a limity – Fakturo',
  description:
    'Kolik je paušální daň v roce 2026 v prvním, druhém a třetím pásmu, jaké jsou limity příjmů, kdo do paušálního režimu smí, do kdy se přihlásit a kdy se paušál vyplatí.',
  answer:
    'Paušální daň spojuje daň z příjmů, sociální a zdravotní pojištění do jedné měsíční platby. V roce 2026 je 9 162 Kč v 1. pásmu, 16 745 Kč ve 2. pásmu a 27 139 Kč ve 3. pásmu. V 1. pásmu se od ledna do června platilo 9 984 Kč, rozdíl je přeplatek.',
  category: 'Daně a odvody',
  published: '2026-10-13',
  updated: '2026-11-29',
  related: ['odvody-osvc', 'danova-evidence-osvc', 'vydaje-osvc-a-uctenky', 'kdy-se-stat-platcem-dph'],
  sources: [FLAT_TAX_2026, FLAT_TAX_ENTRY],
  blocks: [
    {
      t: 'p',
      text: 'Paušální daň spojuje **daň z příjmů, sociální a zdravotní pojištění** do jedné měsíční platby. Samotný vstup do režimu ještě neznamená, že odpadne přiznání a přehledy: podmínky pro daň rovnou paušální dani musíš splnit i za celý rok. Vedle příjmů z podnikání hlídej také další příjmy a ostatní zákonné podmínky.',
    },
    { t: 'h2', text: 'Kolik se platí v roce 2026' },
    {
      t: 'ul',
      items: [
        '**1. pásmo: 9 162 Kč měsíčně** – daň 100 Kč, sociální pojištění 5 756 Kč, zdravotní pojištění 3 306 Kč',
        '**2. pásmo: 16 745 Kč měsíčně** – daň 4 963 Kč, sociální pojištění 8 191 Kč, zdravotní pojištění 3 591 Kč',
        '**3. pásmo: 27 139 Kč měsíčně** – daň 9 320 Kč, sociální pojištění 12 527 Kč, zdravotní pojištění 5 292 Kč',
      ],
    },
    {
      t: 'p',
      text: 'Finanční správa potvrzuje snížení prvního pásma z **9 984 Kč na 9 162 Kč od 1. července 2026**, se zpětnou účinností od ledna. Při úhradě původní částky za celé první pololetí vznikl rozdíl 4 932 Kč; o něj lze snížit některou zálohu do konce roku, nebo po skončení roku požádat o vrácení přeplatku. Běžná měsíční záloha je splatná **do 20. dne v měsíci**. Při zahájení činnosti se první záloha hradí do 20. dne následujícího měsíce spolu se zálohou za tento měsíc.',
    },
    { t: 'h2', text: 'Do kterého pásma patříš' },
    {
      t: 'p',
      text: 'Pásmo určují roční příjmy z podnikání a to, z jakých činností pocházejí. Rozhoduje výdajový paušál, který by se na činnost jinak použil: 80 % u řemeslných živností a zemědělství, 60 % u ostatních živností, 40 % u svobodných povolání a 30 % u pronájmu majetku v podnikání.',
    },
    {
      t: 'ul',
      items: [
        '**1. pásmo** – příjmy do 1 000 000 Kč. Nebo do 1 500 000 Kč, pokud aspoň 75 % z nich spadá pod výdajový paušál 80 % nebo 60 %. Nebo do 2 000 000 Kč, pokud aspoň 75 % spadá pod paušál 80 %',
        '**2. pásmo** – příjmy do 1 500 000 Kč. Nebo do 2 000 000 Kč, pokud aspoň 75 % spadá pod výdajový paušál 80 % nebo 60 %',
        '**3. pásmo** – příjmy do 2 000 000 Kč bez ohledu na druh činnosti',
      ],
    },
    {
      t: 'p',
      text: 'Příklad: programátor s volnou živností (paušál 60 %) a příjmy 1,3 milionu patří do 1. pásma. S příjmy 1,8 milionu do 2. pásma. Instalatér s řemeslnou živností (paušál 80 %) a příjmy 1,9 milionu zůstává v 1. pásmu.',
    },
    { t: 'h2', text: 'Kdo do paušálního režimu smí' },
    {
      t: 'ul',
      items: [
        'OSVČ s příjmy z podnikání do 2 000 000 Kč ročně',
        '**Není plátce DPH.** Identifikovaná osoba do paušálu smí',
        'Nemá příjmy ze zaměstnání, kromě příjmů zdaněných srážkovou daní, třeba z menší dohody o provedení práce',
        'Není v insolvenci a není společníkem veřejné obchodní společnosti ani komplementářem komanditní společnosti',
      ],
    },
    { t: 'h2', text: 'Jak se přihlásit' },
    {
      t: 'p',
      text: 'Oznámení o vstupu do paušálního režimu se standardně podává **do 10. ledna** příslušného roku; při víkendu nebo svátku do následujícího pracovního dne. Pro rok 2026 byla lhůta **12. ledna 2026**. Kdo teprve zahajuje činnost v průběhu roku, podává oznámení nejpozději v den zahájení a musí splnit podmínky pro tento vstup. OSVČ s datovou schránkou zřízenou ze zákona podává formulář elektronicky. Pro další rok vždy ověř aktuální pokyny Finanční správy.',
    },
    { t: 'h2', text: 'Kdy se paušál vyplatí' },
    {
      t: 'ul',
      items: [
        '**Vyplatí se**, když máš příjmy blíž horní hranici svého pásma, nízké skutečné výdaje a nechceš řešit přiznání a přehledy',
        '**Nevyplatí se** u vedlejší činnosti s nízkými příjmy, kde v běžném režimu často neplatíš sociální pojištění vůbec',
        '**Pozor na slevy** – v paušálu neuplatníš slevu na manželku nebo daňové zvýhodnění na děti',
        '**Pozor na limity** – překročení zvoleného pásma nemusí samo znamenat konec paušální daně. Pokud se vejdeš do vyššího pásma a splníš další podmínky, lze včas oznámit jinou výši paušální daně a doplatit rozdíl. Příjmy nad 2 miliony Kč takto napravit nelze',
      ],
    },
    {
      t: 'p',
      text: 'Paušál končí i ve chvíli, kdy se staneš plátcem DPH. Limit pro registraci popisuje článek [Kdy se OSVČ musí stát plátcem DPH](/blog/kdy-se-stat-platcem-dph). Kdo v paušálu není, platí sociální a zdravotní pojištění zvlášť, viz [odvody OSVČ v roce 2026](/blog/odvody-osvc). Jak vést [daňovou evidenci](/blog/danova-evidence-osvc), je v samostatném článku.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Kolik je paušální daň v roce 2026?', a: 'V 1. pásmu 9 162 Kč měsíčně, ve 2. pásmu 16 745 Kč a ve 3. pásmu 27 139 Kč. V 1. pásmu se od ledna do června platilo 9 984 Kč, rozdíl je přeplatek.' },
        { q: 'Do kdy se přihlásit k paušální dani?', a: 'Standardně do 10. ledna daného roku, při víkendu či svátku do následujícího pracovního dne. V roce 2026 to bylo 12. ledna. Při zahájení činnosti během roku se oznámení podává nejpozději v den zahájení, pokud splníš podmínky.' },
        { q: 'Do kdy se platí paušální daň?', a: 'Každý měsíc do 20. dne na účet místně příslušného finančního úřadu.' },
        { q: 'Může být v paušálním režimu plátce DPH?', a: 'Ne. Plátce DPH do paušálu nesmí. Identifikovaná osoba, například kvůli reklamě na Facebooku nebo službám pro firmy v EU, ano.' },
        { q: 'Vyplatí se paušální daň při vedlejší činnosti?', a: 'Většinou ne. Při nízkých příjmech z vedlejší činnosti se v běžném režimu sociální pojištění často neplatí, kdežto v paušálu ho platíš každý měsíc.' },
        { q: 'Co když během roku překročím limit pásma?', a: 'Pokud příjmy odpovídají některému vyššímu pásmu a splníš další podmínky, můžeš v zákonné lhůtě oznámit jinou výši paušální daně a doplatit rozdíl. Není-li tato možnost použitelná, podáváš přiznání a přehledy. Konkrétní lhůtu a formulář ověř u Finanční správy.' },
      ],
    },
    {
      t: 'tip',
      title: 'Limit pásma uvidíš v přehledu',
      text: 'Fakturo zobrazuje vystavené a zaplacené faktury po měsících. Přehled ti pomůže s evidencí, ale sám neurčuje rozhodné příjmy ani splnění podmínek paušálního režimu. Započti i příjmy mimo aplikaci a případné další zákonné úpravy. [Vyzkoušej Fakturo zdarma](/sign-up).',
    },
  ],
}
