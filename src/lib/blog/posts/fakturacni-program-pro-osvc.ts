import type { Post } from '../types'

export const fakturacniProgram: Post = {
  slug: 'fakturacni-program-pro-osvc',
  title: 'Jak vybrat fakturační program pro OSVČ',
  seoTitle: 'Fakturační program pro OSVČ 2026: jak vybrat a co má umět – Fakturo',
  description:
    'Podle čeho vybrat fakturační program nebo online fakturaci: náležitosti, DPH, QR platby, upomínky, export pro účetní, bezpečnost dat a cena.',
  category: 'Šablony a nástroje',
  published: '2026-10-13',
  related: ['jak-vystavit-fakturu', 'elektronicka-faktura-isdoc', 'pausalni-dan-2026'],
  blocks: [
    {
      t: 'p',
      text: 'Fakturu jde vystavit i ve Wordu, ale s každým dalším klientem roste riziko chyb a času stráveného přepisováním. Fakturační program ti hlídá čísla faktur, DPH, splatnost i platby. Tady je, podle čeho vybírat. Píšeme ho jako tvůrci Fakturo, ale checklist platí pro jakýkoli nástroj.',
    },
    { t: 'h2', text: 'Online nebo instalovaný program' },
    {
      t: 'p',
      text: 'Dnes převládá **online fakturace** v prohlížeči. Nic neinstaluješ, data máš na počítači i v mobilu a aktualizace sazeb DPH nebo legislativy přichází sama. Instalovaný program dává smysl, když nechceš mít data v cloudu nebo už používáš účetní software, který fakturaci obsahuje.',
    },
    { t: 'h2', text: 'Co musí umět každý fakturační program' },
    {
      t: 'ul',
      items: [
        'Všechny [náležitosti faktury](/blog/nalezitosti-faktury) pro plátce i neplátce DPH',
        'Aktuální sazby DPH 21 % a 12 % a rozpis DPH po sazbách',
        'Automatické [číslování faktur](/blog/cislovani-faktur) bez duplicit',
        'Zálohové faktury, [opravné doklady a dobropisy](/blog/opravny-danovy-doklad-dobropis)',
        'PDF faktury s [QR platbou](/blog/qr-platba-na-fakture)',
        'Export dat, aby sis mohl faktury kdykoli odnést',
      ],
    },
    { t: 'h2', text: 'Co ušetří nejvíc času' },
    {
      t: 'ul',
      items: [
        '**Doplnění firmy z ARESu** podle IČO, žádné přepisování adres',
        '**Párování plateb** z výpisu banky, ať víš, kdo zaplatil',
        '**Automatické upomínky** po splatnosti, viz [jak napsat upomínku](/blog/upominka-nezaplacena-faktura)',
        '**Pravidelné faktury**, které se vystaví samy, viz [pravidelná fakturace](/blog/pravidelna-fakturace)',
        '**Odkaz pro účetní** nebo export do jejího programu, viz [elektronická faktura a ISDOC](/blog/elektronicka-faktura-isdoc)',
        '**Mobil** – fakturu vystavíš i u klienta, hned po dodání',
      ],
    },
    { t: 'h2', text: 'Na co si dát pozor' },
    {
      t: 'ul',
      items: [
        '**Limity bezplatné verze** – počet faktur, klientů nebo funkcí. Zjisti, co se stane, až limit překročíš',
        '**Převod dat** – jestli jdou faktury a klienti exportovat i importovat, třeba ve formátu ISDOC',
        '**Kde jsou data** – v jaké zemi jsou servery, jestli je přenos šifrovaný a kdo k datům má přístup',
        '**Cizí měny** – pokud fakturuješ do zahraničí, potřebuješ eura a [kurz ČNB](/blog/faktura-v-eurech)',
        '**Podpora** – jestli se máš komu ozvat česky, když něco nefunguje',
      ],
    },
    { t: 'h2', text: 'Fakturační program nebo účetnictví' },
    {
      t: 'p',
      text: 'Fakturační program vystavuje faktury, hlídá platby a dává přehled o příjmech. Pro OSVČ s daňovou evidencí, výdajovým paušálem nebo v [paušálním režimu](/blog/pausalni-dan-2026) to obvykle stačí. Kdo vede podvojné účetnictví, třeba s.r.o., potřebuje navíc účetní program nebo účetní. Fakturační program jí pak předá data exportem.',
    },
    { t: 'h2', text: 'Kolik to stojí' },
    {
      t: 'p',
      text: 'Většina českých online nástrojů má bezplatnou verzi s omezením a placené plány zhruba od stovky do několika stovek korun měsíčně. Při roční platbě bývá sleva. Počítej, kolik času ti nástroj ušetří. Pokud ti každý měsíc vrátí hodinu práce, vyplatí se skoro vždycky.',
    },
    { t: 'h2', text: 'Checklist před výběrem' },
    {
      t: 'ol',
      items: [
        'Vystav zkušební fakturu a zkontroluj, jestli obsahuje vše, co potřebuješ.',
        'Ověř, jak se ukládá a dohledává historie faktur a klientů.',
        'Vyzkoušej aplikaci na mobilu.',
        'Zjisti, jak data vyexportuješ, kdybys chtěl odejít.',
        'Přečti si ceník a limity bezplatné verze.',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Existuje fakturační program zdarma?', a: 'Ano. Většina online nástrojů má bezplatnou verzi s omezením. Ve Fakturu je ve verzi zdarma neomezeně faktur pro až 5 klientů. Jednorázovou fakturu vystavíš i v [generátoru faktur](/generator) bez registrace.' },
        { q: 'Potřebuje OSVČ fakturační program?', a: 'Povinné to není, fakturu můžeš vystavit i ve Wordu nebo podle [vzoru](/blog/vzor-faktury). Program ale ohlídá povinné údaje, čísla, DPH a platby a ušetří čas.' },
        { q: 'Je online fakturace bezpečná?', a: 'Záleží na poskytovateli. Hledej šifrovaný přenos, oddělená data uživatelů, servery v EU nebo zemi s odpovídající ochranou a možnost kdykoli data exportovat.' },
        { q: 'Můžu přejít z jiného fakturačního programu?', a: 'Většinou ano. Do Fakturo převedeš faktury a klienty z Fakturoidu, iDokladu nebo Money S3 přes ISDOC nebo CSV, případně ti je převedeme zdarma.' },
        { q: 'Stačí fakturační program místo účetní?', a: 'Pro OSVČ s daňovou evidencí nebo v paušálním režimu často ano. Pro podvojné účetnictví ne, tam fakturační program data jen předává účetní.' },
      ],
    },
    {
      t: 'tip',
      title: 'Vyzkoušej Fakturo',
      text: 'QR platby, párování plateb z nahraného výpisu a doplnění z ARESu jsou i v plánu zdarma až pro 5 klientů. Start přidá neomezené klienty, cizí měny, nabídky, výdaje a exporty pro účetní. Aktuální cenu podle délky platby najdeš v [ceníku](/cenik). Nebo [začni zdarma](/sign-up).',
    },
  ],
}
