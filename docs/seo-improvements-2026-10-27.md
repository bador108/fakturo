# SEO důležitých stránek — změny 27. 10. 2026

Navazuje na audit 20 veřejných stránek. Úpravy řeší srozumitelnost obsahu,
prolinkování a měření; samy o sobě nezaručují pozice ve vyhledávání.

## Implementace

- Šest českých a anglických vstupních stránek má odlišné titulky a H1 podle
  účelu: jednotlivá zakázka, historie klientů a úhrad, celý fakturační postup,
  bezplatná faktura, první vystavení a vysvětlení generátoru. Odstraněn
  nedoložený slib vystavení za 30 vteřin. Adresy a canonical zůstávají stejné.
- U stránek zaměřených na jednotlivou fakturu vede hlavní tlačítko do veřejného
  generátoru. U historie a celkové fakturace vede k účtu. Kliknutí používají
  existující událost `marketing_cta_clicked`, `placement=landing`, se souhlasem.
- GA4 i anonymizace adres pro Vercel Analytics nyní rozlišují publikované
  články a šest vstupních stránek. Seznam článků vstupuje do prohlížeče jako
  seznam povolených názvů z existujícího build manifestu, bez textů článků.
  Soukromé identifikátory, neznámé adresy, query parametry a sdílené doklady
  mají dál původní ochranu. Změna neovlivňuje historická data ani Search Console.
- Článek `/blog/qr-platba-na-fakture` obsahuje ukázkový doklad, postup nastavení,
  podmínky QR podle skutečného `buildQrPayload`, kontrolu platebních údajů,
  časté otázky a odkaz na specifikaci QR Platby. Generátor a stránka funkcí
  na článek nově odkazují. QR kód není potvrzení zaplacení.
- Česká stránka funkcí rozlišuje placené možnosti Start/Pro u souvisejících
  položek. Pravidelná fakturace má konkrétní postup odpovídající současnému
  formuláři a odkaz na podrobný návod.
- Návod k vystavení faktury má existující ukázku formuláře, označenou jako
  formulář v přihlášeném účtu. Srovnání bezplatných tarifů obsahuje přístupnou
  tabulku, kterou umí zobrazit také textový export `/llms-full.txt`.
- Sitemap uvádí datum změny jen u upravených stránek a jazyků. Datum článků
  se přebírá z jejich `updated`; seznam veřejných adres se nemění.
- Odstraněna duplicitní souborová route `src/app/icon.png`, která kolidovala
  s `public/icon.png` a v místním Next.js vracela HTTP 500. Explicitní metadata
  i mobilní navigace nadále používají `/icon.png` z veřejné složky. V ní je
  zachována původní čtvercová favicon (256 × 256), se stejným znakem Fakturo.

## Hranice ověření zdrojů a další vyhodnocení

Externí web QR Platby a ceníky konkurence zde síťová brána odmítla (403).
U QR odkazu proto není uvedené nové datum porovnání se zdrojem. Tabulka
konkurence pouze převádí dříve ověřené údaje z článku do přehlednější podoby:
viditelně zachovává datum podkladů 22. 10. 2026 a přiznání autorství Fakturo.
Datum aktualizace článku neznamená nové ověření ceníků konkurence.

Bez nového exportu Search Console nelze doložit kanibalizaci, skutečnou indexaci,
prokliky nebo dopad změn. Podobné stránky se proto nemažou ani nepřesměrovávají.
Po získání dat porovnat dotazy a cílové stránky, návštěvy generátoru,
`generator_pdf_downloaded`, registrace a následné používání účtu. Nové členění
GA4 lze vyhodnocovat až od nasazení a pouze u návštěv se souhlasem.

## Ověření této změny

- `npm run lint` a `npx --no-install tsc --noEmit` prošly.
- `npm run test:product`: 41 testů; blogové routování a sitemap: dalších 8 testů.
- HTTP kontrola 26 lokálních veřejných stránek (20 českých a 6 anglických)
  ověřila HTTP 200, unikátní titulky, popisy, jeden H1, vlastní canonical,
  čitelné JSON-LD a nepřítomnost `noindex`.
- Prohlížeč zkontroloval 13 stránek na šířkách 1440 a 390 px: bez JavaScriptových
  výjimek a bez vodorovného přetečení celé stránky. Široká srovnávací tabulka
  má vlastní posouvání a upozornění na mobilu.
- `/icon.png` po sjednocení vrací HTTP 200 a PNG 256 × 256.
- Sitemap má 122 unikátních URL a odpovídající data změn. `/llms-full.txt`
  obsahuje rozšířený článek a čitelnou Markdown tabulku.
- `npm run build` zde zastavilo blokované stažení DM Sans z Google Fonts.
  Vývojový náhled používá náhradní font; produkční font ani jeho nastavení
  se neměnily. Aktuální cloud blokuje také přímý přístup k fakturo.online (403),
  takže z tohoto prostředí nelze potvrdit dokončení automatického Vercel deploye.
- Skutečné kliknutí v Chromium potvrdilo událost pro generátor s adresou
  `/faktura-online-zdarma`; zkušební query parametr se do události nepřenesl.
- Náhled obrázku QR faktury byl v headless prohlížeči po zdržení responsivního
  načítání ověřen s vynuceným načtením jedné varianty obrázku. Varianty 640,
  750 a 3840 vracejí HTTP 200. Produkční `srcset` a lazy loading se neměnily.
