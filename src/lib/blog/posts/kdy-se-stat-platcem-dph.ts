import type { Post } from '../types'

export const kdyStatPlatcemDph: Post = {
  slug: 'kdy-se-stat-platcem-dph',
  title: 'Kdy se OSVČ musí stát plátcem DPH v roce 2026',
  seoTitle: 'OSVČ a plátce DPH 2026: limit 2 miliony a kdy se registrovat – Fakturo',
  description:
    'Limit obratu pro povinnou registraci k DPH v roce 2026, do kdy podat přihlášku, od kdy jsi plátcem a co se změní na fakturách. Podle pravidel platných od roku 2025.',
  category: 'DPH',
  published: '2026-09-21',
  updated: '2026-10-13',
  related: ['nalezitosti-faktury', 'faktura-neplatce-dph', 'pausalni-dan-2026'],
  blocks: [
    {
      t: 'p',
      text: 'Dokud jsi neplátce, fakturuješ bez DPH a nemáš s ní žádnou administrativu. Jakmile obrat překročí limit, registrace k DPH je povinná. Chyba se tu může opravdu prodražit, protože DPH by se ti počítala zpětně z faktur, které jsi už vystavil bez ní.',
    },
    { t: 'h2', text: 'Limit dva miliony korun' },
    {
      t: 'p',
      text: 'Od roku 2025 se obrat sleduje za **kalendářní rok**. Když za něj přesáhne **2 000 000 Kč**, musíš se stát plátcem DPH. Do konce roku 2024 platil limit milion korun a počítalo se dvanáct po sobě jdoucích měsíců. Do obratu patří tržby z činnosti, ne zisk.',
    },
    { t: 'h2', text: 'Do kdy se přihlásit a od kdy platíš' },
    {
      t: 'ul',
      items: [
        'Přihlášku k registraci podáš do **10 pracovních dnů** od překročení limitu',
        'Při překročení 2 000 000 Kč se plátcem stáváš od **1. ledna následujícího roku**, pokud si v přihlášce nezvolíš dřívější den',
        'Když v témže roce přesáhneš **2 536 500 Kč**, jsi plátcem hned **od následujícího dne**',
        'Příklad: v září přesáhneš 2 miliony, přihlášku podáš do 10 pracovních dnů a plátcem jsi od 1. ledna. Kdyby obrat do konce roku přesáhl 2 536 500 Kč, stal by ses plátcem hned následující den',
      ],
    },
    { t: 'h2', text: 'Dobrovolná registrace' },
    {
      t: 'p',
      text: 'Plátcem se můžeš stát i dřív, dobrovolně. Dává to smysl, když fakturuješ hlavně firmám, které jsou samy plátci, nebo když pořizuješ drahé vybavení a chceš z něj odečíst DPH. Počítej ale s tím, že přibude přiznání k DPH a kontrolní hlášení. A plátce DPH už nemůže být v [paušálním režimu](/blog/pausalni-dan-2026).',
    },
    { t: 'h2', text: 'Co se změní na fakturách' },
    {
      t: 'ul',
      items: [
        'Přibude tvoje DIČ',
        'Na faktuře musí být datum uskutečnění zdanitelného plnění',
        'DPH se rozepisuje po sazbách, dnes 21 % a 12 %',
        'Musíš vést evidenci DPH a odvádět daň',
      ],
    },
    {
      t: 'p',
      text: 'Kompletní seznam povinných údajů najdeš v článku [Náležitosti faktury](/blog/nalezitosti-faktury).',
    },
    { t: 'h2', text: 'Identifikovaná osoba' },
    {
      t: 'p',
      text: 'Pokud nejsi plátce, ale kupuješ služby nebo zboží z jiné země EU, například reklamu nebo software, můžeš se stát takzvanou identifikovanou osobou. Identifikovanou osobou se stáváš také ve chvíli, kdy poskytneš službu firmě v jiném státě EU, viz [faktura do zahraničí](/blog/faktura-do-zahranici). Není to totéž co plátce, řeší se tím jen DPH u těchto zahraničních obchodů. Podrobnosti ověř u finančního úřadu.',
    },
    {
      t: 'faq',
      items: [
        { q: 'Jaký je limit pro plátce DPH v roce 2026?', a: '2 000 000 Kč obratu za kalendářní rok. Když v průběhu roku přesáhneš 2 536 500 Kč, stáváš se plátcem hned od následujícího dne.' },
        { q: 'Do kdy musím podat přihlášku k DPH?', a: 'Do 10 pracovních dnů od překročení limitu, a to i u limitu 2 milionů, kdy se plátcem stáváš až od 1. ledna dalšího roku.' },
        { q: 'Počítají se do obratu výdaje nebo zisk?', a: 'Ne. Obrat jsou tržby z činnosti bez odečtení výdajů. Rozhoduje, kolik ti za tvou práci nebo zboží náleží (tedy co jsi vyfakturoval), ne kolik ti zůstalo.' },
        { q: 'Vyplatí se registrace k DPH dobrovolně?', a: 'Někdy ano, hlavně když fakturuješ firmám, které jsou samy plátci, nebo když nakupuješ drahé vybavení a chceš si odečíst DPH. Počítej ale s přiznáním k DPH a kontrolním hlášením.' },
        { q: 'Co se po registraci změní na fakturách?', a: 'Přibude DIČ, datum uskutečnění zdanitelného plnění a rozpis DPH podle sazeb. Faktura se stává daňovým dokladem, viz [vzor faktury plátce DPH](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Limit si pohlídáš v přehledu',
      text: 'V přehledu aplikace Fakturo vidíš příjmy po měsících, takže víš, jak blízko limitu jsi. Když už jsi plátce, [Fakturo počítá DPH po sazbách](/funkce) a rozepíše ji na faktuře.',
    },
  ],
}
