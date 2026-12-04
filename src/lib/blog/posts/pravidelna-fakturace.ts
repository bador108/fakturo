import type { Post } from '../types'

export const pravidelnaFakturace: Post = {
  slug: 'pravidelna-fakturace',
  title: 'Pravidelná fakturace a jak ji zautomatizovat',
  seoTitle: 'Pravidelná fakturace: jak automatizovat faktury – Fakturo',
  description:
    'Kdy se vyplatí opakované faktury, na co si dát pozor a jak nastavit pravidelnou fakturaci krok za krokem, aby se odesílala sama.',
  answer:
    'Pravidelná fakturace se hodí, když každý měsíc vystavuješ stejné doklady stejným klientům, aby se odesílaly samy. Nepravidelné doplatky fakturuj zvlášť a nemíchej je do pravidelné šablony.',
  category: 'Automatizace',
  published: '2026-09-21',
  updated: '2026-11-10',
  related: ['upominka-nezaplacena-faktura', 'qr-platba-na-fakture', 'nalezitosti-faktury'],
  blocks: [
    {
      t: 'p',
      text: 'Tento návod ukazuje, jak nastavit pravidelnou fakturaci, aby se stejné faktury odesílaly samy. Pokud každý měsíc vystavuješ stejné doklady stejným klientům, děláš práci, kterou má za tebe dělat počítač. Co umí automatické opakované faktury ve Fakturu, je na stránce [pravidelné fakturace](/pravidelne-fakturace).',
    },
    { t: 'h2', text: 'Kdy se pravidelná fakturace hodí' },
    {
      t: 'ul',
      items: [
        'Správa webu nebo sociálních sítí za měsíční paušál',
        'Pronájem prostoru nebo vybavení',
        'Předplatné a licence pro klienty',
        'Dlouhodobé zakázky se stejnou částkou každý měsíc',
        'Účetnictví, mzdy a další služby s pevnou cenou',
      ],
    },
    { t: 'h2', text: 'Na co si dát pozor' },
    {
      t: 'ul',
      items: [
        'Když se částka mění, faktura se sama nezmění. Změnu musíš do šablony zapsat',
        'Plátce DPH musí mít správné datum uskutečnění zdanitelného plnění, u měsíčního paušálu obvykle poslední den měsíce, viz [DUZP](/blog/duzp-datum-zdanitelneho-plneni)',
        'Každá faktura potřebuje vlastní číslo a variabilní symbol',
        'Smlouva s klientem by měla pravidelnou fakturaci a její termíny zmiňovat',
      ],
    },
    { t: 'h2', text: 'Postup krok za krokem' },
    {
      t: 'ol',
      items: [
        'Přidej klienta a ověř jeho údaje, ideálně přes registr ARES',
        'Vytvoř šablonu faktury s položkami, cenou a DPH',
        'Zvol frekvenci: měsíčně, čtvrtletně nebo ročně',
        'Nastav den vystavení a datum první faktury',
        'Zkontroluj první vystavenou fakturu a nech si ji od klienta odsouhlasit',
        'Sleduj platby. Pokud klient nezaplatí, pomůže [upomínka](/blog/upominka-nezaplacena-faktura)',
      ],
    },
    {
      t: 'p',
      text: 'Nepravidelné doplatky, jako je hodinový nadstandard nad paušál, fakturuj zvlášť. Nemíchej je do pravidelné šablony, jinak přestane být přehledná.',
    },
    { t: 'h2', text: 'Kolik času si tím ušetříš' },
    {
      t: 'p',
      text: 'Pokud máš třeba pět klientů s měsíčním paušálem, je to šedesát faktur za rok. Při pěti minutách na jednu to dělá pět hodin práce, které můžeš strávit něčím užitečnějším. Důležitější je ale to, že žádná faktura nezapadne.',
    },
    {
      t: 'tip',
      title: 'Pravidelné faktury ve Fakturu',
      text: 'V [plánu Pro](/cenik) nastavíš šablonu jednou a Fakturo faktury podle plánu vystaví a pošle klientovi e-mailem. Jednorázovou fakturu si nejdřív můžeš vystavit v [generátoru zdarma](/faktura-online-zdarma). Šablony jsou popsané na stránce [Pravidelná fakturace](/pravidelne-fakturace).',
    },
  ],
}
