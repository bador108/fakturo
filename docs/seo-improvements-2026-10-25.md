# SEO úpravy podle říjnových dat Search Console

Datum změn: 25.–26. října 2026. Navazuje na export Výkonu z 25. října, jehož data končí 23. října. Surové exporty a podrobná analýza zůstávají lokálně v ignorovaném `output/audit/gsc-2026-10-25`; nejsou součástí veřejného webu.

## Obsah a vnitřní odkazy

- `vzor-faktury` slouží k výběru a stažení šablony. Sedm původních souborů zůstává na začátku článku; nový přehled vysvětluje volbu typu dokladu a rozdíl mezi PDF, Wordem a Excelem.
- `faktura-neplatce-dph` je výslovně postup pro běžnou tuzemskou fakturu českého neplátce. Přímé odkazy na existující PDF/Word/Excel jsou před velkým obrázkem. Doplněný postup vede od kontroly údajů k vlastnímu dokladu.
- `faktura-bez-dph` rozlišuje důvody neúčtování daně a odkazuje na odpovídající konkrétní postup. Volba souboru není prezentovaná jako určení daňového režimu.
- Homepage a úvod blogu mají přímé, popisné vstupy k těmto návodům. Zachované adresy, samostatné canonicaly a role článků umožňují vyhodnotit jejich výkon jednotlivě.
- Přehled faktur bez DPH také zpřesňuje základní pravidlo u přeshraničních B2B služeb, výjimky a ověřování odběratele. Odkazuje na existující oficiální zdroje EU; samotná zahraniční adresa ani chybějící DIČ neurčují režim daně.
- Data aktualizace se mění jen u tří obsahově upravených článků. Nebyly přidané nové částky, smyšlená odbornost ani sliby výsledků ve vyhledávání.

## Stažení veřejných PDF vzorů

Pravidlo `*.pdf` v `.vercelignore` vyřazovalo i tři veřejné vzory, přestože jsou v repozitáři. Tři přesné výjimky pro `public/blog/vzory/` je zahrnují do nasazení. Ostatní PDF zůstávají vyloučená. Dostupnost všech sedmi souborů je nutné ověřovat na skutečném nasazení, nejen na místním disku.

## Skutečný HTTP stav neexistujících cest

Catch-all stránku `src/app/[locale]/[...rest]/page.tsx` nahrazuje `route.ts`. Odpověď sestavuje `src/lib/seo/not-found-response.ts`: HTTP 404 pro GET i HEAD, existující překlady všech deseti jazyků, escapované texty, místní navigace, `no-store` a `X-Robots-Tag: noindex, nofollow`.

Důvodem je možnost odeslání HTTP 200 při streamování layoutu před pozdějším `notFound()`. Nová odpověď určuje stav před vykreslováním aplikace. Jde o lehký samostatný dokument bez klientských providerů, analytiky a účtových dat. Existující not-found komponenty zůstávají pro vlastní chyby konkrétních stránek.

Neexistující jednosložkový slug článku jinak zachytí konkrétní `blog/[slug]` stránka a může nadále streamovat HTTP 200. Middleware proto takový požadavek vnitřně přepíše na samostatnou 404 odpověď; adresa v prohlížeči zůstává zachovaná. Malý seznam slugů odvozuje `scripts/blog-route-manifest.mjs` při sestavení z názvů souborů článků. Regrese hlídá shodu se skutečně publikovanými příspěvky, takže middleware neimportuje jejich obsah. Přesměrování cizojazyčného blogu na české adresy a stahování souborů mají zachované chování.

Regrese `tests/not-found-response.test.mjs` je součástí `npm run test:regression`. Před nasazením je nutná kontrola skutečného sestavení: neznámé jednoduché, vnořené a lokalizované cesty, chybějící soubory a blogový slug, GET/HEAD a současně existující stránky, stahování a navigace přes Next Link. Jednotkové ověření helperu samo neprokazuje stav HTTP z Next.js.

## Vyhodnocení změn

První kontrola po nasazení má potvrdit správné produkční HTML, odkazy a HTTP stavy. Teprve potom má smysl srovnávat stejnou kombinaci dotaz/URL/země v stejně dlouhých obdobích GSC, s oddělením předběžných dnů. U malých počtů kliknutí nelze ze změny samotného CTR určit příčinu ani úspěch.

Tyto úpravy neprokazují, že byla příčinou slabých pozic chyba titulku, kanibalizace nebo soft 404. GSC Výkon neměří dokončené registrace či první faktury. Úspěšné sestavení a nasazení nejsou zárukou růstu pozic.
