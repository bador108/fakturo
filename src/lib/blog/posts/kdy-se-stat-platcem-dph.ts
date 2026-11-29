import type { Post } from '../types'
import { VAT_REGISTRATION } from '../sources'

export const kdyStatPlatcemDph: Post = {
  slug: 'kdy-se-stat-platcem-dph',
  title: 'Kdy se OSVČ musí stát plátcem DPH v roce 2026',
  seoTitle: 'Plátce DPH 2026: limity 2 000 000 a 2 536 500 Kč – Fakturo',
  description:
    'Limit obratu pro povinnou registraci k DPH v roce 2026, do kdy podat přihlášku, od kdy jsi plátcem a co se změní na fakturách. Podle pravidel platných od roku 2025.',
  answer:
    'Od roku 2025 se obrat pro povinnou registraci k DPH sleduje za kalendářní rok. Když za něj přesáhne 2 000 000 Kč, musíš se stát plátcem DPH. Když v průběhu roku přesáhneš 2 536 500 Kč, stáváš se plátcem hned od následujícího dne.',
  category: 'DPH',
  published: '2026-09-21',
  updated: '2026-11-29',
  related: ['identifikovana-osoba-dph', 'faktura-mezi-platcem-a-neplatcem-dph', 'pausalni-dan-2026', 'odvody-osvc'],
  sources: [VAT_REGISTRATION],
  blocks: [
    {
      t: 'p',
      text: 'U běžného tuzemského plnění jako neplátce DPH nevyčísluješ, viz [faktura bez DPH](/blog/faktura-bez-dph). Povinnosti ale mohou vzniknout i neplátci, například u přeshraničních služeb jako identifikované osobě. Jakmile obrat překročí limit, registrace k DPH je povinná. Chyba se tu může opravdu prodražit, protože DPH by se ti počítala zpětně z faktur, které jsi už vystavil bez ní.',
    },
    { t: 'h2', text: 'Limit dva miliony korun' },
    {
      t: 'p',
      text: 'Od roku 2025 se obrat sleduje za **kalendářní rok**. Když za něj přesáhne **2 000 000 Kč**, musíš se stát plátcem DPH. V letech 2023 a 2024 se sledoval limit 2 000 000 Kč za nejvýše 12 bezprostředně předcházejících po sobě jdoucích kalendářních měsíců. Obrat v tuzemsku vymezuje § 4a zákona o DPH; není totožný se ziskem ani se součtem všech pohybů na účtu.',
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
    { t: 'tool', id: 'vat-threshold' },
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
      text: 'Kompletní seznam povinných údajů najdeš v článku [Náležitosti faktury](/blog/nalezitosti-faktury). Od té chvíle fakturuješ s DPH plátcům i neplátcům. Jak se tyto dvě situace liší, popisuje článek [jak fakturovat plátcům a neplátcům](/blog/faktura-mezi-platcem-a-neplatcem-dph). Vedle DPH řeší OSVČ v běžném režimu i [odvody na sociální a zdravotní pojištění](/blog/odvody-osvc) a případně [daňovou evidenci](/blog/danova-evidence-osvc).',
    },
    { t: 'h2', text: 'Identifikovaná osoba' },
    {
      t: 'p',
      text: 'Pokud nejsi plátce, ale kupuješ služby nebo zboží z jiné země EU, například reklamu nebo software, můžeš se stát takzvanou identifikovanou osobou. Identifikovanou osobou se stáváš také ve chvíli, kdy poskytneš službu firmě v jiném státě EU, viz [faktura do zahraničí](/blog/faktura-do-zahranici). Není to totéž co plátce, řeší se tím jen DPH u těchto zahraničních obchodů. Registraci, přiznání, přepočet cizí měny i vztah k paušální dani rozebírá článek [identifikovaná osoba k DPH](/blog/identifikovana-osoba-dph).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Jaký je limit pro plátce DPH v roce 2026?', a: '2 000 000 Kč obratu za kalendářní rok. Když v průběhu roku přesáhneš 2 536 500 Kč, stáváš se plátcem hned od následujícího dne.' },
        { q: 'Do kdy musím podat přihlášku k DPH?', a: 'Do 10 pracovních dnů od překročení limitu, a to i u limitu 2 milionů, kdy se plátcem stáváš až od 1. ledna dalšího roku.' },
        { q: 'Počítají se do obratu výdaje nebo zisk?', a: 'Ne. Obrat v tuzemsku vymezuje § 4a zákona o DPH. Rozhodují příslušné úplaty za uskutečněná plnění s místem plnění v tuzemsku, nikoli zisk nebo pouhý součet vystavených faktur a bankovních příjmů. Některá plnění se nezapočítávají.' },
        { q: 'Vyplatí se registrace k DPH dobrovolně?', a: 'Někdy ano, hlavně když fakturuješ firmám, které jsou samy plátci, nebo když nakupuješ drahé vybavení a chceš si odečíst DPH. Počítej ale s přiznáním k DPH a kontrolním hlášením.' },
        { q: 'Co se po registraci změní na fakturách?', a: 'Přibude DIČ, datum uskutečnění zdanitelného plnění a rozpis DPH podle sazeb. Faktura se stává daňovým dokladem, viz [vzor faktury plátce DPH](/blog/nalezitosti-faktury).' },
      ],
    },
    {
      t: 'tip',
      title: 'Limit si pohlídáš v přehledu',
      text: 'Přehled příjmů není automatický výpočet zákonného obratu pro DPH. Zahrnutí konkrétních plnění si ověř s účetní. Pro první doklad použij [generátor faktur](/faktura-online-zdarma), a když už jsi plátce, [Fakturo počítá DPH po sazbách](/funkce) a rozepíše ji na faktuře.',
    },
  ],
}
