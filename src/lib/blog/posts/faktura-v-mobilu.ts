import type { Post } from '../types'

export const fakturaVMobilu: Post = {
  slug: 'faktura-v-mobilu',
  title: 'Jak vystavit fakturu z mobilu',
  seoTitle: 'Faktura z mobilu zdarma: postup a QR platba – Fakturo',
  description:
    'Jak vystavit fakturu v mobilu přímo u klienta: co má umět aplikace na fakturaci, jak ji nainstalovat na Android i iPhone a jak klient zaplatí přes QR kód.',
  answer:
    'Fakturu v mobilu vystavíš v aplikaci nebo ve webové aplikaci pro fakturaci. Vybereš klienta, přidáš položky a fakturu pošleš e-mailem, nebo necháš klienta zaplatit přes QR kód. Webovou aplikaci lze nainstalovat na plochu telefonu.',
  category: 'Šablony a nástroje',
  published: '2026-10-13',
  updated: '2026-10-19',
  related: ['fakturacni-program-pro-osvc', 'qr-platba-na-fakture', 'jak-poslat-fakturu-emailem'],
  blocks: [
    {
      t: 'p',
      text: 'Řemeslník dokončí práci u zákazníka, grafik odevzdá návrh na schůzce, lektor skončí kurz. Ve všech případech je nejlepší vystavit fakturu hned, ne večer u počítače. Jednorázovou fakturu vytvoříš v [generátoru faktur z mobilu](/faktura-online-zdarma) bez registrace. Vyplníš údaje, zkontroluješ částku a stáhneš PDF.',
    },
    { t: 'h2', text: 'Aplikace nebo web' },
    {
      t: 'p',
      text: 'Fakturovat v telefonu můžeš přes aplikaci z obchodu, nebo přes webovou aplikaci v prohlížeči. Moderní webové aplikace jdou **nainstalovat na plochu** a chovají se jako běžná aplikace, jen je nemusíš stahovat z obchodu. I webová aplikace může v telefonu ukládat data a zabírat místo. Faktury máš pak stejné v mobilu i na počítači.',
    },
    { t: 'h2', text: 'Co má umět aplikace na faktury v mobilu' },
    {
      t: 'ul',
      items: [
        '**Doplnění firmy podle IČO**, ať v telefonu nepřepisuješ adresy',
        '**Uložené klienty a položky**, které vybereš jedním ťuknutím',
        '**Automatické číslování** a správnou DPH',
        '**QR platbu** na faktuře',
        '**Odeslání e-mailem** přímo z aplikace',
        '**Přehled**, kdo zaplatil a co je po splatnosti',
      ],
    },
    { t: 'h2', text: 'Jak vystavit fakturu v mobilu' },
    {
      t: 'ol',
      items: [
        'Otevři [generátor faktur](/faktura-online-zdarma), nebo v přihlášeném účtu zvol novou fakturu.',
        'V účtu vyber uloženého klienta. V generátoru zadej IČO a spusť vyhledání v ARES.',
        'Přidej položky. Uložené šablony ušetří psaní.',
        'Zkontroluj datum splatnosti a částku.',
        'V generátoru stáhni PDF a pošli ho klientovi z telefonu. S vyplněným IBAN bude obsahovat QR platbu. Přímé odeslání z Faktura máš v přihlášeném účtu.',
      ],
    },
    { t: 'h2', text: 'Jak klient zaplatí' },
    {
      t: 'p',
      text: 'Nejrychlejší je [QR platba](/blog/qr-platba-na-fakture). Klient naskenuje kód v bankovní aplikaci, platba se předvyplní i s [variabilním symbolem](/blog/variabilni-symbol) a stačí ji potvrdit. Okamžitá platba mezi českými bankami dorazí během pár vteřin.',
    },
    { t: 'h2', text: 'Jak dát Fakturo do telefonu' },
    {
      t: 'ul',
      items: [
        '**Android (Chrome)**: otevři fakturo.online, v menu se třemi tečkami zvol „Nainstalovat aplikaci“ nebo „Přidat na plochu“',
        '**iPhone (Safari)**: otevři fakturo.online, ťukni na Sdílet a zvol „Přidat na plochu“',
      ],
    },
    {
      t: 'p',
      text: 'Ikona se objeví na ploše a Fakturo se otevře bez lišty prohlížeče, jako běžná aplikace.',
    },
    { t: 'h2', text: 'Na co si dát pozor' },
    {
      t: 'ul',
      items: [
        'Před odesláním zkontroluj údaje, na malém displeji se snadno přehlédne překlep',
        'Zamykej telefon, máš v něm údaje o klientech',
        'Bez internetu se faktura neodešle, pošli ji, až budeš online',
      ],
    },
    {
      t: 'faq',
      items: [
        { q: 'Jak vystavit fakturu v mobilu?', a: 'V aplikaci nebo webové aplikaci pro fakturaci. Vybereš klienta, přidáš položky a fakturu pošleš e-mailem nebo necháš klienta zaplatit přes QR kód.' },
        { q: 'Existuje aplikace na faktury zdarma?', a: 'Ano. Fakturo je zdarma pro neomezeně faktur až pro 5 klientů a funguje v mobilu i na počítači. Jednorázovou fakturu vystavíš i v [generátoru faktur](/faktura-online-zdarma) bez registrace.' },
        { q: 'Musím aplikaci stahovat z obchodu?', a: 'U Fakturo ne. Otevřeš ho v prohlížeči a přidáš na plochu, chová se pak jako běžná aplikace.' },
        { q: 'Je faktura vystavená v mobilu platná?', a: 'Ano. Na zařízení nezáleží, rozhoduje, jestli faktura obsahuje všechny povinné údaje, viz [náležitosti faktury](/blog/nalezitosti-faktury).' },
        { q: 'Uvidím faktury z mobilu i na počítači?', a: 'Ano. Faktury jsou uložené v účtu, takže je máš všude, kde se přihlásíš.' },
      ],
    },
    {
      t: 'tip',
      title: 'Fakturo v kapse',
      text: 'Fakturo funguje v mobilu i na počítači a jde nainstalovat na plochu. Firmu doplní podle IČO, přidá QR platbu a fakturu pošle e-mailem. [Začni zdarma](/sign-up).',
    },
  ],
}
