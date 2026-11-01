# Fakturo v Seznam Vyhledávání

## Co je připravené

- Kanonická adresa webu je `https://fakturo.online` (bez `www`).
- `https://fakturo.online/robots.txt` už oznamuje mapu `https://fakturo.online/sitemap.xml`. Druhá sitemapa pro Seznam není potřeba.
- Serverové HTML podporuje značku `seznam-wmt` z proměnné `SEZNAM_SITE_VERIFICATION`. Ověření Googlu a Bingu zůstává zachované.
- Googlebot, SeznamBot i kontrolní nástroj IndexNow dostávají metadata přímo v `<head>`. Next.js u běžného prohlížeče dál může metadata streamovat; výchozí seznam ostatních robotů je zachovaný. Při upgradu Nextu ověř také jeho import seznamu robotů v `next.config.mjs`.
- Nástroj `npm run seo:seznam` připraví nebo výslovně odešle oznámení změněných veřejných URL přes Seznam IndexNow.
- IndexNow má vlastní kořenový textový klíč v `public/`. Tento soubor je veřejný důkaz vlastnictví podle protokolu a musí na webu zůstat. Není to heslo ani ověřovací kód Seznam Webmasteru.

Příprava ani přijetí oznámení nepotvrzují, že Seznam stránku indexuje. Stav konkrétní adresy musí potvrdit Seznam Webmaster nebo jeho API.

## Dokončení ověření v Seznam Webmasteru

1. Otevři [Seznam Webmaster](https://reporter.seznam.cz/wm) pod účtem, který má web spravovat. Pokud tam web už je, použij jeho existující správu; nové ověření pod jiným účtem může změnit správce.
2. Pro správnou službu `https://fakturo.online` zkopíruj hodnotu `content` ze značky `<meta name="seznam-wmt" content="…">`. Nekopíruj heslo ani API klíč účtu.
3. Ve webovém projektu Vercelu **fakturo** nastav tuto hodnotu do `SEZNAM_SITE_VERIFICATION` pro Production a znovu nasaď web. Nejde o oddělený projekt instalátoru Windows.
4. Ověř v původním HTML hlavní stránky, že se značka skutečně nachází v `<head>`. Ověření nelze řešit přidáním značky až JavaScriptem.
5. Pak v Seznam Webmasteru dokonči ověření a zkontroluj přístup robota, počty stránek a chyby. Novému webu se data mohou zobrazit s odstupem.

Bez skutečného kódu z účtu Seznamu nelze tento krok dokončit. IndexNow funguje samostatně a tento kód nenahrazuje.

## Oznamování nových a změněných stránek

Nejdřív změnu nasaď a ověř její veřejnou kanonickou adresu. Výchozí režim pouze připravuje oznámení; neposílá požadavek do Seznamu:

```powershell
npm run seo:seznam -- --url https://fakturo.online/faktura-online
```

Pro skutečné odeslání konkrétní změněné stránky přidej `--submit`:

```powershell
npm run seo:seznam -- --url https://fakturo.online/faktura-online --submit
```

Pro více adres použij opakovaný `--url` nebo soubor s jednou absolutní URL na řádek:

```powershell
npm run seo:seznam -- --urls-file D:/cesta/zmenene-stranky.txt
```

Nástroj vybírá jen kanonické adresy z aktuální veřejné sitemapy a pro odeslání ověřuje dostupnost klíče, odpověď stránky a pokyny pro indexaci. Přihlašování, dashboard, neveřejná data, adresy s parametry a cizí domény se tímto nástrojem neposílají.

Neposílej automaticky celou sitemapu ani opakovaně nezměněné stránky. Pro úplný seznam slouží sitemap. Po chybě nebo omezení požadavků nejdřív zjisti příčinu; úspěšné odpovědi neopakuj jen kvůli chybějícímu okamžitému výsledku v hledání.

## Kontrola výsledku

- HTTP 200: oznámení bylo přijato; indexace není potvrzená.
- HTTP 202: oznámení bylo přijato, ale ověření klíče ještě čeká na zpracování.
- Chyby 403/422: ověř zveřejněný klíč a přesné adresy URL.
- HTTP 429: služba omezuje požadavky; nástroj je automaticky neopakuje.

Výsledný přehled URL doplňuj údaji z účtu Seznam Webmasteru: URL, stav indexace, důvod, datum zjištění a výsledek případného oznámení. Přítomnost v sitemapě ani úspěšný HTTP stav nejsou důkazem indexace.

## Oficiální podklady

- [Seznam Webmaster: ověření a data](https://o-seznam.cz/napoveda/vyhledavani/seznam-webmaster/)
- [SeznamBot a sitemap](https://o-seznam.cz/napoveda/vyhledavani/seznambot/sitemap-xml/)
- [Seznam: protokol IndexNow](https://o-seznam.cz/napoveda/vyhledavani/seznambot/protokol-indexnow/)
- [IndexNow: pravidla oznamování změn](https://www.indexnow.org/faq)
