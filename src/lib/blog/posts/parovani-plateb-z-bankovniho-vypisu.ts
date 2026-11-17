import type { Post } from '../types'

export const parovaniPlateb: Post = {
  slug: 'parovani-plateb-z-bankovniho-vypisu',
  title: 'Párování plateb z bankovního výpisu',
  seoTitle: 'Párování plateb z bankovního výpisu krok za krokem | Fakturo',
  description: 'Jak spárovat platby s fakturami z bankovního výpisu. Nahraj CSV, ABO nebo GPC, zkontroluj navržené shody a potvrď úhrady. Bez ručního hledání faktur.',
  answer:
    'Párování plateb z bankovního výpisu ukáže, které faktury už klienti zaplatili. Ve Fakturu nahraješ soubor z banky, prohlédneš návrhy a potvrdíš správné shody; přímé připojení k účtu k tomu není potřeba.',
  category: 'Platby a upomínky',
  published: '2026-10-19',
  related: ['qr-platba-na-fakture', 'variabilni-symbol', 'upominka-nezaplacena-faktura'],
  blocks: [
    { t: 'p', text: 'Párování plateb z bankovního výpisu ti pomůže zjistit, které faktury už klienti zaplatili. Ve Fakturu nahraješ soubor z banky, prohlédneš návrhy a potvrdíš správné shody. Přímé připojení k účtu nepotřebuješ.' },
    { t: 'h2', text: 'Co si připravit' },
    { t: 'ul', items: ['Výpis příchozích plateb z internetového bankovnictví za zvolené období.', 'Soubor ve formátu CSV, ABO nebo GPC. U textového souboru záleží na jeho skutečném formátu.', 'Vystavené faktury označené jako odeslané a správné variabilní symboly.'] },
    { t: 'h2', text: 'Jak platby spárovat ve Fakturu' },
    { t: 'ol', items: ['Přihlas se a otevři přehled faktur.', 'V bance stáhni výpis a nahraj ho do párování plateb.', 'Zkontroluj navržené shody podle faktury, částky, měny a údajů platby.', 'Vyber správné shody a potvrď je. Faktury se označí jako zaplacené.'] },
    { t: 'h2', text: 'Proč hlídat variabilní symbol' },
    { t: 'p', text: 'Jedinečný [variabilní symbol](/blog/variabilni-symbol) pomáhá určit, ke které faktuře platba patří. Když ho klient přepíše špatně nebo vynechá, návrh si ověř podle dalších údajů. [QR platba](/blog/qr-platba-na-fakture) klientovi symbol předvyplní a omezí překlepy.' },
    { t: 'h2', text: 'Částečná platba nebo jiná měna' },
    { t: 'p', text: 'Platba nemusí přesně odpovídat faktuře. Klient mohl poslat jen část, zaplatit víc dokladů najednou nebo odečíst poplatek. Takovou úhradu nejdřív ověř v bance. Nepotvrzuj celou fakturu jen proto, že sedí jméno odesílatele.' },
    { t: 'h2', text: 'Co zkontrolovat před upomínkou' },
    { t: 'p', text: 'Nejdřív nahraj aktuální výpis a ověř poslední platby. Až pak řeš [upomínku nezaplacené faktury](/blog/upominka-nezaplacena-faktura). V přehledu [faktur online](/) tak budeš pracovat s čerstvými údaji.' },
    { t: 'tip', title: 'Párování máš i zdarma', text: 'Párování z výpisu je součástí Free plánu. Vystavuj neomezeně faktur pro až 5 klientů a kontroluj úhrady na jednom místě. [Vyzkoušej zdarma](/sign-up).' },
    { t: 'faq', items: [
      { q: 'Musím Fakturu dát přístup do banky?', a: 'Ne. Stáhneš výpis z internetového bankovnictví a nahraješ soubor. Přímé bankovní připojení tento postup nepoužívá.' },
      { q: 'Jaké formáty můžu nahrát?', a: 'CSV, ABO a GPC. Formáty bank se liší, proto při problému zkontroluj skutečný obsah souboru a vyzkoušej jiný podporovaný export.' },
      { q: 'Označí se faktury jako zaplacené hned po nahrání?', a: 'Ne. Nejprve uvidíš návrhy. Až vybrané shody zkontroluješ a potvrdíš, změní se stav faktur.' },
      { q: 'Co když klient neposlal variabilní symbol?', a: 'Platbu ověř podle částky, měny, účtu a dalších údajů. Bez jasné shody nepotvrzuj celou fakturu jako zaplacenou.' },
    ] },
  ],
}
