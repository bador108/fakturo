import type { Post } from '../types'

export const fakturaAnglicky: Post = {
  slug: 'faktura-anglicky',
  title: 'Faktura v angličtině se vzorem a slovníkem pojmů',
  seoTitle: 'Faktura anglicky: vzor a překlad pojmů (invoice, VAT, due date) – Fakturo',
  description:
    'Jak se řekne faktura anglicky a jak přeložit údaje na faktuře: dodavatel, odběratel, DUZP, splatnost, DPH. Slovník pojmů a vzorové texty pro zahraniční klienty.',
  answer:
    'Faktura se anglicky řekne invoice, faktura plátce DPH je tax invoice nebo VAT invoice. Pro zahraničního klienta je nejjednodušší dvojjazyčná faktura: česky kvůli finančnímu úřadu a anglicky kvůli klientovi.',
  category: 'Zakázky a klienti',
  published: '2026-10-13',
  related: ['faktura-do-zahranici', 'faktura-v-eurech', 'jak-poslat-fakturu-emailem'],
  blocks: [
    {
      t: 'p',
      text: 'Faktura se anglicky řekne **invoice**. Faktura plátce DPH, tedy daňový doklad, je **tax invoice** nebo **VAT invoice**. Když fakturuješ zahraničnímu klientovi, nejjednodušší je dvojjazyčná faktura, česky a anglicky. Česky kvůli finančnímu úřadu, anglicky kvůli klientovi.',
    },
    { t: 'h2', text: 'Slovník údajů na faktuře' },
    {
      t: 'ul',
      items: [
        'Faktura – **Invoice**',
        'Číslo faktury – **Invoice number**',
        'Dodavatel – **Supplier** (nebo From)',
        'Odběratel – **Customer**, **Bill to**',
        'IČO – **Company ID**, **Company registration number**',
        'DIČ – **VAT ID**, **VAT number** (s předponou země, např. CZ12345678)',
        'Datum vystavení – **Issue date**, **Invoice date**',
        'Datum splatnosti – **Due date**',
        'DUZP – **Date of supply**, **Tax point date**',
        'Popis / položka – **Description**, **Item**',
        'Množství – **Quantity** (Qty)',
        'Jednotková cena – **Unit price**',
        'Základ daně – **Tax base**, **Net amount**',
        'Sazba DPH – **VAT rate**',
        'DPH – **VAT**',
        'Celkem k úhradě – **Total due**, **Amount due**',
        'Bankovní účet – **Bank account**, mezinárodně **IBAN** a **BIC (SWIFT)**',
        'Variabilní symbol – **Payment reference** (zahraniční platby VS neznají)',
        'Způsob platby – **Payment method**, převodem = **Bank transfer**',
      ],
    },
    { t: 'h2', text: 'Druhy dokladů anglicky' },
    {
      t: 'ul',
      items: [
        'Zálohová faktura – **Advance invoice**, **Proforma invoice**',
        'Daňový doklad – **Tax invoice**',
        'Opravný daňový doklad, dobropis – **Credit note**',
        'Vrubopis (zvýšení částky) – **Debit note**',
        'Cenová nabídka – **Quote**, **Quotation**',
        'Upomínka – **Payment reminder**',
        'Potvrzení o platbě – **Receipt**',
      ],
    },
    { t: 'h2', text: 'Vzorové texty na fakturu' },
    {
      t: 'template',
      title: 'Anglické texty na fakturu',
      text: 'Not registered for VAT. (Dodavatel není plátcem DPH.)\n\nReverse charge – VAT to be accounted for by the recipient (Article 196 of Council Directive 2006/112/EC). (Daň odvede zákazník.)\n\nPayment due within 14 days. Please use invoice number 20260001 as payment reference.\n\nThank you for your business.',
    },
    { t: 'h2', text: 'Jak udělat dvojjazyčnou fakturu' },
    {
      t: 'ul',
      items: [
        'Popisky piš oběma jazyky, třeba „Datum splatnosti / Due date“',
        'Datum zapisuj jednoznačně, např. 27 Oct 2026 nebo 2026-10-27. Zápis 10/27/2026 Evropané čtou jinak než Američané',
        'Uveď měnu u každé částky, nejlépe kódem (EUR, USD)',
        'Přidej IBAN a BIC, zahraniční klient české číslo účtu nepoužije',
        'Plátce DPH uvede DPH i v korunách, viz [faktura v eurech](/blog/faktura-v-eurech)',
      ],
    },
    {
      t: 'p',
      text: 'Co se mění na faktuře pro firmu v jiném státě EU nebo mimo EU, popisuje článek [faktura do zahraničí](/blog/faktura-do-zahranici).',
    },
    {
      t: 'faq',
      items: [
        { q: 'Jak se řekne faktura anglicky?', a: 'Invoice. Faktura plátce DPH, tedy daňový doklad, je tax invoice nebo VAT invoice.' },
        { q: 'Jak se anglicky řekne DIČ a IČO?', a: 'DIČ je VAT ID nebo VAT number, IČO je Company ID nebo Company registration number.' },
        { q: 'Jak přeložit datum splatnosti a DUZP?', a: 'Datum splatnosti je due date, DUZP je date of supply nebo tax point date.' },
        { q: 'Jak napsat anglicky, že nejsem plátce DPH?', a: 'Například „Not registered for VAT“ nebo „The supplier is not a VAT payer“.' },
        { q: 'Musí být faktura pro zahraničního klienta česky?', a: 'Zákon češtinu nepředepisuje, finanční úřad si ale u cizojazyčného dokladu může vyžádat překlad. Proto je nejpraktičtější dvojjazyčná faktura.' },
      ],
    },
    {
      t: 'tip',
      title: 'Faktura v angličtině jedním kliknutím',
      text: 'Ve Fakturu si u každé faktury vybereš jazyk, angličtinu i dalších osm. Popisky, data i texty o DPH se přeloží samy a v plánu Start fakturuješ i v eurech nebo dolarech. [Vyzkoušej to zdarma](/sign-up).',
    },
  ],
}
