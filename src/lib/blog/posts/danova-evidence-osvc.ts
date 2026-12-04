import type { Post } from '../types'
import { ACCOUNTING_ACT, TAX_RECORDS } from '../sources'

// Text je návrh k lidské kontrole řádek po řádku. Účetní kontrola je doporučená, hlavně u okamžiku zaznamenání příjmu a limitu pro účetnictví.
export const danovaEvidenceOsvc: Post = {
  slug: 'danova-evidence-osvc',
  title: 'Daňová evidence pro OSVČ: co to je a jak ji vést',
  seoTitle: 'Daňová evidence OSVČ: jak ji vést krok za krokem',
  description:
    'Co je daňová evidence OSVČ, čím se liší od účetnictví a výdajového paušálu, co musí obsahovat a kdy se do ní počítá zaplacená faktura. S příkladem na přelomu roku.',
  answer:
    'Daňová evidence je zjednodušený systém pro OSVČ, které nevedou účetnictví a neuplatňují výdaje paušálem. Eviduje příjmy a výdaje a také majetek a dluhy podle § 7b zákona o daních z příjmů. Příjem se zpravidla zaznamená, až když platba opravdu přijde.',
  category: 'Daně a odvody',
  published: '2026-11-29',
  related: ['vydaje-osvc-a-uctenky', 'pausalni-dan-2026', 'odvody-osvc'],
  blocks: [
    {
      t: 'p',
      text: 'Daňová evidence je zjednodušený způsob, jak OSVČ zjistí základ daně z příjmů, když nevede účetnictví a neuplatňuje výdaje paušálem. Eviduje příjmy a výdaje a také majetek a dluhy. Upravuje ji § 7b zákona o daních z příjmů. Není to účetnictví a není to paušální daň.',
    },
    { t: 'h2', text: 'Tři způsoby, jak dojít k základu daně' },
    {
      t: 'p',
      text: 'OSVČ má v zásadě tři cesty. Účetnictví, typicky podvojné, s výsledovkou a rozvahou. Daňovou evidenci podle § 7b. A výdajové paušály podle § 7 odst. 7, kdy se výdaje neprokazují doklad po dokladu, ale vezme se procento z příjmů.',
    },
    {
      t: 'p',
      text: 'Kdo nevede účetnictví, neuplatňuje paušál výdajů a není v paušálním režimu, postupuje podle § 7b, tedy vede daňovou evidenci (§ 7 odst. 13). Paušální daň je ještě jiný režim: jedna měsíční platba místo přiznání. Tu popisuje článek [paušální daň 2026](/blog/pausalni-dan-2026).',
    },
    { t: 'h2', text: 'Kdo musí vést účetnictví' },
    {
      t: 'p',
      text: 'Fyzická osoba podnikatel se stává účetní jednotkou, když její obrat podle zákona o DPH, včetně některých plnění osvobozených od daně, za bezprostředně předcházející kalendářní rok přesáhne **25 000 000 Kč**. Účetnictví pak vede od prvního dne následujícího kalendářního roku (§ 1 odst. 2 písm. e) zákona o účetnictví). Účetní jednotkou je i ten, kdo je zapsaný v obchodním rejstříku, nebo kdo se pro účetnictví rozhodne sám. Pro většinu OSVČ s běžnými příjmy zůstává daňová evidence, nebo paušál.',
    },
    { t: 'h2', text: 'Co evidence musí obsahovat' },
    {
      t: 'p',
      text: 'Podle § 7b obsahuje údaje o příjmech a výdajích, v členění potřebném pro zjištění základu daně, a údaje o majetku a dluzích. K poslednímu dni zdaňovacího období zjistíš skutečný stav zásob, hmotného majetku, pohledávek a dluhů a o tom uděláš zápis. Případné rozdíly upraví základ daně.',
    },
    {
      t: 'p',
      text: 'Evidenci musíš uschovat za všechna zdaňovací období, u kterých ještě neuplynula lhůta pro stanovení daně. Samotné § 7b lhůtu v letech neříká, odvíjí se od daňového řádu, proto doklady neskartuj po roce.',
    },
    { t: 'h2', text: 'Kdy se příjem a výdaj zaznamená' },
    {
      t: 'p',
      text: 'V daňové evidenci se obecně vychází z toho, kdy peníze opravdu přišly a kdy odešly. Zákon o daních z příjmů v § 5 odst. 1 mluví o příjmech plynoucích poplatníkovi ve zdaňovacím období. V praxi to znamená: vystavená, ale nezaplacená faktura se do příjmů daného roku nepočítá. Zaplacený výdaj v prosinci do něj patří, i když se služba táhne do ledna. U některých situací, třeba zápočtů nebo nepeněžitých příjmů, jsou výjimky. Když si nejsi jistý, nech si to potvrdit účetní.',
    },
    { t: 'h2', text: 'Skutečné výdaje, nebo paušál' },
    {
      t: 'p',
      text: 'Když nechceš evidovat výdaje doklad po dokladu, můžeš uplatnit výdajový paušál. Je to 80 % z příjmů, nejvýše 1 600 000 Kč, u zemědělství a řemeslných živností. 60 % a nejvýše 1 200 000 Kč u ostatních živností. 40 % a nejvýše 800 000 Kč u jiných příjmů ze samostatné činnosti. 30 % a nejvýše 600 000 Kč u nájmu majetku v obchodním majetku. Způsob nelze zpětně měnit. I u paušálu musíš vést záznamy o příjmech a evidenci pohledávek (§ 7 odst. 8). Co je daňový výdaj a jak schovat účtenky, je v článku [výdaje OSVČ a účtenky](/blog/vydaje-osvc-a-uctenky). Tady to dál rozebírat nebudu, ať se oba texty nepřekrývají.',
    },
    { t: 'h2', text: 'Příklad' },
    {
      t: 'p',
      text: 'Tomáš Beneš, copywriter, vystaví 20. prosince 2026 fakturu na 30 000 Kč. Klient ji zaplatí 5. ledna 2027. V daňové evidenci je to příjem roku 2027, ne roku 2026. Naopak softwarové předplatné za 10 000 Kč, které Tomáš zaplatí 28. prosince 2026, patří do výdajů roku 2026, pokud je to daňový výdaj. Kdyby stejnou fakturu uplatňoval výdajovým paušálem, výdaj by neřešil a do příjmů roku 2027 by šlo celých 30 000 Kč.',
    },
    { t: 'h2', text: 'Časté chyby' },
    {
      t: 'ul',
      items: [
        'Míchat osobní a firemní platby na jednom účtu a pak složité hledat, co je příjem z podnikání',
        'Nezaznamenat výdaj, který už je zaplacený, protože doklad dohledám později',
        'Neuschovat doklady, nebo spoléhat na termopapír, který za rok vybledne',
        'Zapomenout na inventuru k 31. prosinci',
        'Chtít po skončení roku zpětně přejít z paušálu na skutečné výdaje, což zákon nedovolí',
      ],
    },
    { t: 'h2', text: 'Ruční tabulka a Fakturo' },
    {
      t: 'p',
      text: 'Daňovou evidenci můžeš vést v tabulce, v sešitě, nebo v účetním programu. Fakturo za tebe daňovou evidenci nevede. To, co umí, je držet vystavené faktury, hlídat, které jsou zaplacené, a u [plánů Start a Pro](/cenik) evidovat výdaje včetně fotky účtenky. Z těch čísel si v [odhadu daní](/dane) spočítáš orientační daň a odvody. Konečný základ daně, inventuru majetku a podání přiznání si stejně musíš sestavit sám, nebo s účetní.',
    },
    {
      t: 'p',
      text: 'Ve Fakturu máš příjmy z faktur a výdaje na jednom místě a z nich si spočítáš odhad daní. Odvody v běžném režimu, které z evidence také potřebuješ, rozebírá článek [odvody OSVČ](/blog/odvody-osvc).',
    },
    {
      t: 'faq',
      items: [
        {
          q: 'Musím vést daňovou evidenci, když uplatňuji výdajový paušál?',
          a: 'Ne. U paušálu stačí záznamy o příjmech a evidence pohledávek. Daňovou evidenci podle § 7b vede ten, kdo uplatňuje skutečné výdaje a nevede účetnictví.',
        },
        {
          q: 'Kdy zaúčtovat fakturu vystavenou v prosinci a zaplacenou v lednu?',
          a: 'V daňové evidenci zpravidla až v roce, kdy platba přišla. V příkladu výše by to byl leden 2027. U konkrétní situace to ověř s účetní.',
        },
        {
          q: 'Jak dlouho evidenci schovávat?',
          a: 'Za všechna období, u kterých ještě běží lhůta pro stanovení daně. Nepočítej automaticky s pěti lety a doklady neskartuj, dokud si lhůtu neověříš.',
        },
        {
          q: 'Stačí mi na evidenci Excel?',
          a: 'Stačí, pokud v něm uvidíš příjmy, výdaje, majetek a dluhy a na konci roku uděláš inventuru. Forma není předepsaná, obsah ano.',
        },
        {
          q: 'Liší se daňová evidence od účetnictví jen tím, že je jednodušší?',
          a: 'Hlavně tím, že není podvojné účetnictví a nesestavuješ účetní závěrku. Pořád ale musí být průkazná a na konci roku musí sedět stavy majetku a dluhů.',
        },
      ],
    },
    {
      t: 'tip',
      title: 'Příjmy a výdaje na jednom místě',
      text: 'Ve Fakturu máš příjmy z faktur a výdaje na jednom místě a z nich si spočítáš [odhad daní](/dane). [Založ účet zdarma](/sign-up).',
    },
  ],
  sources: [
    {
      ...TAX_RECORDS,
      detail: '§ 5 odst. 1: základ daně z příjmů plynoucích ve zdaňovacím období. § 7 odst. 7 a 8: výdajové paušály a povinnost vést záznamy o příjmech a evidenci pohledávek. § 7 odst. 13: kdo postupuje podle § 7b. § 7b: obsah daňové evidence, inventura a úschova.',
      checked: '2026-11-29',
    },
    {
      ...ACCOUNTING_ACT,
      detail: '§ 1 odst. 2 písm. e): fyzická osoba podnikatel je účetní jednotkou, pokud její obrat za bezprostředně předcházející kalendářní rok přesáhl 25 000 000 Kč, a to od prvního dne následujícího kalendářního roku.',
      checked: '2026-11-29',
    },
  ],
}
