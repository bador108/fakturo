import type { Post } from '../types'

export const kdyStatPlatcemDph: Post = {
  slug: 'kdy-se-stat-platcem-dph',
  title: 'Kdy se OSVČ musí stát plátcem DPH',
  description:
    'Limit obratu pro povinnou registraci k DPH, do kdy podat přihlášku, od kdy jsi plátcem a co se změní na fakturách.',
  category: 'DPH',
  published: '2026-09-21',
  updated: '2026-10-02',
  related: ['nalezitosti-faktury', 'faktura-neplatce-dph', 'zalohova-faktura-nebo-danovy-doklad'],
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
      text: 'Plátcem se můžeš stát i dřív, dobrovolně. Dává to smysl, když fakturuješ hlavně firmám, které jsou samy plátci, nebo když pořizuješ drahé vybavení a chceš z něj odečíst DPH. Počítej ale s tím, že přibude přiznání k DPH a kontrolní hlášení.',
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
      text: 'Pokud nejsi plátce, ale kupuješ služby nebo zboží z jiné země EU, například reklamu nebo software, můžeš se stát takzvanou identifikovanou osobou. Není to totéž co plátce, řeší se tím jen DPH u těchto zahraničních nákupů. Podrobnosti ověř u finančního úřadu.',
    },
    {
      t: 'tip',
      title: 'Limit si pohlídáš v přehledu',
      text: 'V přehledu aplikace Fakturo vidíš příjmy po měsících, takže víš, jak blízko limitu jsi. Když už jsi plátce, [Fakturo počítá DPH po sazbách](/funkce) a rozepíše ji na faktuře.',
    },
  ],
}
