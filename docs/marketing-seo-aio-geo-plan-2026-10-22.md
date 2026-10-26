# Fakturo: plán marketingu, SEO a dohledatelnosti v AI

**Datum:** 22. října 2026 · **Výchozí verze:** `5dcf0b0` na větvi `master`.

## Co bych zlepšil nejdřív

Ano, další zlepšení dávají smysl. Největší přínos očekávám od jednodušší první návštěvy, důvěryhodnějšího obsahu a jasného rozdělení témat mezi stránky. Web už má velkou část technického SEO připravenou. Další práce má přivádět lidi, kteří skutečně vystaví fakturu a vrátí se.

První tři kroky:

1. Přestat zakrývat nabídku automatickým výběrem země a vyjasnit dvě hlavní akce: účet versus faktura bez registrace.
2. Ověřit nejcitlivější články, doplnit přímé zdroje a u produktu sjednotit cenu, omezení a způsob přihlášení.
3. Zkontrolovat v Search Console, které z podobných vstupních stránek Google skutečně používá, a podle toho jejich témata rozlišit nebo stránky sloučit.

**SEO** zde znamená dohledatelnost ve vyhledávačích. **AIO/GEO** používám pro dohledatelnost a citování v AI odpovědích, například ChatGPT, Copilot nebo AI funkcích Googlu. Tyto disciplíny se značně překrývají. V tomto dokumentu GEO neznamená geografické cílení.

Tento soubor je podklad pro realizaci. V rámci jeho přípravy se neměnilo chování aplikace ani nastavení produkce. Windows aplikace zůstává mimo tento plán.

**Doplnění po instalaci Claude SEO:** postupy a nástroje z verze 2.5.0 potvrdily hlavní priority a rozšířily kontrolu sitemap na všech 122 URL. Výsledek včetně důkazů a hranic je v [navazujícím ověření](D:/fakturo-master/docs/claude-seo-verification-2026-10-22.md). Instalace je popsaná v [claude-seo.md](D:/fakturo-master/docs/claude-seo.md).

## Co bylo skutečně ověřeno

- Aktuální veřejný web a čistá první návštěva v izolovaném prohlížeči.
- Zdrojové soubory landing page, ceníku, lokalizace, analytiky, blogu a SEO.
- HTTP a metadata vzorku 21 URL včetně homepage, ceníku, generátoru, šesti vstupních stránek, anglických variant, článku, registrace, robots, sitemap a llms souborů.
- Aktuální oficiální dokumentace Google, OpenAI a Bing. Odkazy jsou u příslušných doporučení a na konci.

**Neověřeno:** data účtu Google Search Console, Bing Webmaster Tools a GA4, skutečné pozice, objemy hledání, zpětné odkazy, konverzní poměry a produkční Core Web Vitals z reálných návštěv. Dokument proto nepřisuzuje webu vymyšlené SEO skóre a neslibuje konkrétní růst návštěvnosti.

Strojový záznam HTTP kontroly je lokálně v `output/audit/seo-live-review.json`; složka je ignorovaná Gitem. Vzorová kontrola není úplný crawl všech stránek.

### Co už funguje a má zůstat zachované

| Oblast | Ověřený stav |
| --- | --- |
| Veřejné stránky | Hlavní produktové URL ve vzorku vracejí HTTP 200, mají vlastní title, canonical a jeden H1. |
| Jazyky | Homepage, ceník a generátor mají odkazy na 10 jazyků a `x-default`. Šest specializovaných vstupních stránek má CS/EN a `x-default`. |
| Sitemap | `/sitemap.xml` vrací XML se 122 položkami; zdroj obsahuje jazykové alternativy a data skutečných obsahových změn. |
| Obsah | Blog už má 34 článků, vzory ke stažení, návody, příbuzné odkazy a kalkulačku DPH. |
| Strukturovaná data | Existují Organization, WebSite, SoftwareApplication/WebApplication, Article a BreadcrumbList podle typu stránky. |
| AI souhrny | `/llms.txt` i `/llms-full.txt` fungují a ceny čerpají ze společného ceníku. |
| Indexace účtů | Registrace i přihlášení mají `noindex`; sdílené faktury a účetní odkazy mají ve zdroji `noindex` a `no-referrer`. |
| Aktivace a měření | Existuje generátor bez registrace, přenos faktury do účtu, průvodce první fakturou a události registrace/první faktury. |

Mapa `PROJECT_MAP.md` obsahuje i staré odstavce: například některé části popírají existenci blogu nebo ISDOC. Pro tento plán rozhodoval skutečný kód a živý web.

## Prioritizovaný seznam práce

P1 = udělat v první etapě; P2 = navazující zlepšení nebo kontrola podle dat; P3 = rozvoj po vyhodnocení. Označení neznamená, že je celý web neindexovatelný.

| ID | Priorita | Co | Kde | Výsledek |
| --- | --- | --- | --- | --- |
| M1 | P1 | První návštěva bez automatického překryvu | CountryChooser, homepage | Návštěvník nejprve uvidí produkt. |
| M2 | P1 | Srozumitelné CTA a kratší cesta k ukázce | homepage, HomeAuthLinks, české texty | Je jasné, zda bude potřeba registrace. |
| C1 | P1 | Ověření článků a přímé zdroje | blog/posts, ArticleSources, typ Post | Ověřitelný obsah o fakturaci a daních. |
| C2 | P1 | Důvěra a konzistentní tvrzení | české texty, O nás, ceník, llms | Stejná fakta pro zákazníka i vyhledávače. |
| S1 | P1 | Rozdělení vyhledávacích záměrů | landing-pages, sitemap, ProductLinks | Každá důležitá URL má vlastní účel. |
| A1 | P1 | Výchozí měření a obchodní konverze | GSC/Bing/GA4, product-events | Rozhodování podle aktivních a platících uživatelů. |
| G1 | P2 | Přenášet zdroje do AI exportu | seo/llms.ts | Export neztrácí důkazy přítomné na webu. |
| S2 | P2 | Pravidla pro neveřejné a jazykové URL | robots.ts, metadata layoutů | Omezení zbytečného procházení. |
| S3 | P2 | Jednotná identita a produktové schema | seo/product.ts, homepage, JsonLd | Konzistentní popis Faktura. |
| M3 | P2 | Stručnější ceník | PricingSection | Snadnější výběr mezi tarify. |
| P1 | P2 | Změřit mobilní výkon a neexistující URL | PSI/GSC, demo komponenty, catch-all | Optimalizace podle naměřeného problému. |
| G2 | P3 | Praktické ukázky, reference a distribuce | existující blog, video, partneři | Vlastní obsah a ověřitelné zmínky. |

## M1 — Nezakrývat produkt hned při příchodu

**Nález:** při čisté první návštěvě homepage vyskočí velký dialog „Odkud fakturuješ“. Kód ho otevírá po 400 ms a zamyká scroll. Jde o potvrzené chování; jeho vliv na konverzi zatím změřený není.

**Kde upravit:** [CountryChooser.tsx](D:/fakturo-master/src/components/i18n/CountryChooser.tsx:43), případně jeho umístění v [jazykovém layoutu](D:/fakturo-master/src/app/[locale]/layout.tsx:73).

**Jak:** na marketingových stránkách nechat přepínač země a jazyka v navigaci, ale neotevírat dialog automaticky. Zemi se zeptat při tvorbě první faktury, pokud ještě není určená. U existujícího účtu zachovat uložené nastavení a oddělení země od jazyka. Neměnit ověřené směrování přihlášených uživatelů jen kvůli této marketingové úpravě.

**Ověření:** nová návštěva bez cookies na mobilu i desktopu; hero a CTA jsou ihned přístupné, explicitní přepínač funguje, generátor se správně ptá na zemi. Porovnat počet prvních faktur na návštěvu před změnou a po ní; samotný nárůst kliknutí nestačí.

## M2 — Jasně oddělit účet a jednorázovou fakturu

**Nález:** úvodní odstavec vysvětluje generátor bez registrace, ale hlavní tlačítko „Zkus to teď zdarma“ vede na registraci. Ukázky aplikace existují, jen jsou výrazně níž na dlouhé stránce.

**Kde:** [homepage](D:/fakturo-master/src/app/[locale]/page.tsx:88), [HomeAuthLinks](D:/fakturo-master/src/components/home/HomeAuthLinks.tsx:16), [české texty](D:/fakturo-master/src/i18n/messages/cs.json:190).

**Jak:** pojmenovat akce „Vytvořit účet zdarma“ a „Vystavit fakturu bez registrace“. Jako první test bych zkusil generátor jako hlavní akci pro studenou návštěvnost. Rozhodnutí ponechat na poměru dokončených prvních faktur a pozdějších registrací, nikoliv na dojmu.

Návrh úvodu k vyzkoušení:

> Faktury a platby na jednom místě.
>
> Vystav PDF s QR platbou bez registrace. Pro další zakázky si ulož klienty a sleduj úhrady v účtu zdarma až pro 5 klientů.

Zachovat přirozené použití tématu „faktura online“ v title nebo úvodním textu. Slib „30 vteřin“ buď doložit reprezentativním testem a podmínkami, například s uloženými údaji, nebo ho zmírnit. Neměřit čas jen v předvyplněné animaci.

Přesunout jednu stručnou ukázku reálného výstupu výš. Zkrátit opakující se vysvětlení funkcí; podrobnosti nechat na `/funkce` a v návodech. Zachovat důležité odkazy a užitečný text v HTML.

**Ověření:** návštěvník pozná cíl tlačítka před kliknutím, na mobilu rychle najde ukázku a nevznikne regresní chyba v přenosu faktury z generátoru do účtu.

## C1 — Odborný obsah se zdroji a poctivou kontrolou

**Nález:** jen 7 ze 34 souborů článků má pole `sources`. Autor je ve strukturovaných datech organizace Fakturo; viditelná šablona ukazuje datum a dobu čtení, nikoliv konkrétního autora nebo ověřovatele. Organizační autor sám o sobě není chyba. Rezervou je doložitelnost citlivých tvrzení.

**Kde:** [typ Post](D:/fakturo-master/src/lib/blog/types.ts:22), [šablona článku](D:/fakturo-master/src/app/[locale]/(public)/blog/[slug]/page.tsx:63), [ArticleSources](D:/fakturo-master/src/components/blog/ArticleSources.tsx:3), [zdrojové odkazy](D:/fakturo-master/src/lib/blog/sources.ts).

**První obsah k prověření:**

| Existující článek | Co prověřit a doplnit |
| --- | --- |
| [pausalni-dan-2026.ts](D:/fakturo-master/src/lib/blog/posts/pausalni-dan-2026.ts:21) | Konkrétní částky, účinnost změn a popis přeplatků proti aktuálním úředním podkladům. |
| [splatnost-faktury.ts](D:/fakturo-master/src/lib/blog/posts/splatnost-faktury.ts:62) | Repo sazby pro jednotlivá pololetí, právní základ a výpočet příkladu. |
| [nalezitosti-faktury.ts](D:/fakturo-master/src/lib/blog/posts/nalezitosti-faktury.ts) | Rozlišit požadavky podle plátcovství a situace; dát zdroj ke konkrétním tvrzením. |
| [faktura-do-zahranici.ts](D:/fakturo-master/src/lib/blog/posts/faktura-do-zahranici.ts) | Rozdělit scénáře země, odběratele a DPH; neopírat univerzální radu jen o obecný disclaimer. |
| [faktura-online-zdarma-srovnani-2026.ts](D:/fakturo-master/src/lib/blog/posts/faktura-online-zdarma-srovnani-2026.ts) | Doložit porovnávané tarify a omezení odkazy na oficiální ceníky, s datem kontroly. |

Tento audit **nepotvrzuje správnost ani nesprávnost uvedených daňových částek**. Potvrzuje chybějící podklady přímo v příslušných článcích. Ověřit je před dalším propagováním obsahu.

**Jak:** doplnit relevantní odkazy na Finanční správu, ČSSZ, příslušné zdravotní pojišťovny, ČNB a účinné znění předpisů podle tématu. U kritického tvrzení vysvětlit, jak se zdroj vztahuje k danému případu. Do modelu přidat volitelná pole pro skutečného autora, skutečnou kontrolu a datum kontroly. Zobrazit je jen tehdy, když proběhly; jméno odborníka ani kvalifikaci nevymýšlet.

U každého prioritního článku přidat vlastní praktický příklad nebo ukázku dokladu. Krátká přímá odpověď na začátku má pomoci čtenáři; není potřeba uměle rozsekávat text do stanoveného počtu slov kvůli AI.

**Ověření:** zobrazený autor, datum a zdroje souhlasí s JSON-LD; příklady jsou přepočítané; `updated` a sitemap `lastmod` se změní po skutečné úpravě obsahu. Nejprve zlepšit existující články, potom rozšiřovat počet.

## C2 — Důvěru opřít o fakta a sjednotit tvrzení

**Kde:** [cs.json](D:/fakturo-master/src/i18n/messages/cs.json:255), [FAQ o důvěře](D:/fakturo-master/src/i18n/messages/cs.json:282), [informace o provozovateli](D:/fakturo-master/src/i18n/messages/cs.json:1066), [cenové konstanty](D:/fakturo-master/src/lib/pricing.ts:10).

**Jak:**

- Nahradit odpověď o „starém kódu“ a roku 2012 konkrétním provozovatelem, kontaktem, exportem dat a ověřenou informací o zálohách. Tyto podklady zčásti existují na `/o-nas` a v provozní dokumentaci.
- Zpřesnit tvrzení „přihlášení ověřujeme kódem z e-mailu“: uživatel se může přihlásit přes Google nebo heslem, kódy mají další ověřovací role.
- Sjednotit popis umístění dat: Londýn je v Evropě, ale není v EU. Nezaměňovat umístění databáze za umístění všech subdodavatelů nebo právní certifikaci.
- Ceny a limity čerpat z `pricing.ts`; výslovně rozlišovat měsíční cenu při roční platbě a skutečně účtovanou roční částku.
- V `llms.ts` změnit neurčité „vše z plánu Zdarma bez limitů“ na přesné „vše z plánu Zdarma a neomezený počet klientů“.
- „Nejoblíbenější“ u Startu použít jen při doložení skutečnými daty. Jinak například „Pro pravidelnou fakturaci“.
- Veřejné srovnání konkurence opatřit datem a přímými odkazy na oficiální zdroje. Nepodložené hodnocení rychlosti a počtu kroků nahradit popsanou metodou nebo vypustit.

**Ověření:** homepage, ceník, FAQ, llms souhrn a schema říkají stejná fakta. Reference mají souhlas skutečných zákazníků. Žádné vymyšlené počty uživatelů, recenze ani certifikace.

## S1 — Rozdělit témata mezi URL a prověřit jejich překryv

**Nález:** šest CS/EN vstupních stránek je samostatně indexovatelných a každá má vlastní canonical. Několik z nich míří na velmi podobný záměr: `/faktura-online`, `/faktury-online`, `/online-fakturace`, `/faktura-online-zdarma`, `/vystavit-fakturu-online`, `/generator-faktur`, vedle homepage a samotného `/generator`.

To je **riziko překryvu**, nikoliv důkaz penalizace nebo již probíhajícího propadu. Skutečné soupeření URL o stejné dotazy je potřeba ověřit v Search Console.

**Kde:** [landing-pages.ts](D:/fakturo-master/src/lib/seo/landing-pages.ts), [landing-routes.ts](D:/fakturo-master/src/lib/seo/landing-routes.ts:3), [ProductLanding](D:/fakturo-master/src/components/seo/ProductLanding.tsx), [ProductLinks](D:/fakturo-master/src/components/seo/ProductLinks.tsx), [sitemap](D:/fakturo-master/src/app/sitemap.ts:16), [homepage](D:/fakturo-master/src/app/[locale]/page.tsx).

**Navržená pracovní mapa záměrů:**

| URL | Hlavní účel |
| --- | --- |
| `/` | Produkt Fakturo: pro koho je, co řeší, proč mu věřit. |
| `/generator` | Nástroj pro okamžité vytvoření jednorázové faktury bez registrace. |
| `/cenik` | Cena, limity, rozdíly tarifů a podmínky placení. |
| `/funkce` | Přehled schopností a jejich konkrétních omezení. |
| `/online-fakturace` | Práce s evidencí více faktur a úhrad, nikoliv další obecný generátor. |
| `/blog/jak-vystavit-fakturu` | Postup a praktické chyby při vystavování. |
| `/blog/vzor-faktury` | Výběr a stažení vzoru. |
| `/blog/faktura-online-zdarma-srovnani-2026` | Doložené porovnání nástrojů podle konkrétních potřeb. |

**Jak:** exportovat alespoň 28 dní dat dotaz × stránka, při nízké návštěvnosti použít delší období. Ověřit dotazy, vybranou canonical a indexaci podobných URL. U stránek s užitečně odlišným účelem doplnit vlastní obsah a odpovídající odkazy. U skutečně nadbytečné stránky zvolit jednu cílovou URL, přesměrovat ji trvale, opravit interní odkazy, sitemap i hreflang.

Nedávat automaticky všechny canonical na homepage. Nerušit stránky pouze kvůli podobným slovům v názvu. Také nevytvářet desítky dalších variant „faktura online“ bez odlišné hodnoty pro návštěvníka. [Google popisuje přesměrování, canonical a sitemap jako různě silné signály pro sjednocení URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

**Ověření:** vybraná cílová URL má HTTP 200, stará má nejvýše jeden trvalý přechod, interní odkazy a sitemap vedou přímo na cíl. Zachované jazykové verze odkazují navzájem na existující ekvivalenty.

## A1 — Vyhodnocovat skutečnou aktivaci a obchodní výsledek

**Nález:** [stávající analytika](D:/fakturo-master/src/lib/analytics/product-events.ts:19) už měří zahájení generátoru, stažení PDF, přenos do účtu, dokončení registrace, první fakturu a onboarding. Není důvod nasazovat další analytický nástroj pro stejné události.

**Kde:** `product-events.ts`, [SiteAnalytics](D:/fakturo-master/src/components/consent/SiteAnalytics.tsx), [Homepage CTA](D:/fakturo-master/src/components/home/HomeAuthLinks.tsx), [PricingSection](D:/fakturo-master/src/components/PricingSection.tsx), checkout a ověřený Stripe webhook pro obchodní agregace.

**Jak:**

1. V Search Console ověřit vlastnictví domény, sitemap, indexaci prioritních URL, vybranou canonical a dotazy. Ověřovací metadata už mají implementaci v jazykovém layoutu; stav účtu zatím neznáme.
2. V Bing Webmaster Tools ověřit indexaci a dostupný přehled AI Performance. Report rozlišuje citace a citované stránky; citace není návštěva ani objednávka. [Dokumentace Bing](https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c).
3. Do existující vrstvy doplnit omezené události pro hlavní CTA a zahájení checkoutu. Cíl a umístění tlačítka držet jako pevný výčet.
4. Potvrzené zaplacení odvozovat z ověřeného billing stavu, nikoliv z návštěvy děkovací stránky. Zabránit dvojímu započtení. Anonymní agregace obchodních dat a marketingová analytika nejsou automaticky stejný datový tok.
5. Měřit návrat k práci a opakované vystavení faktury po 7/30 dnech. Respektovat souhlas a neslibovat úplnou atribuční přesnost u všech účtů.
6. AI zdroje návštěv doplnit do stávajícího pevného číselníku referrerů po ověření jejich skutečných domén. Dnes se běžně zařadí jen do obecného `referral`. Samotná návštěva od AI zdroje nedokládá všechny citace.

**Minimální přehled:** návštěva → použití generátoru → PDF nebo registrace → první uložená faktura → návrat → předplatné. Rozlišovat uživatele a počty událostí, období, kanál a jazyk. Osobní údaje, názvy klientů, identifikátory dokladů, přístupové tokeny ani celé URL nedávat do marketingové analytiky.

**Ověření:** při odmítnutém souhlasu se nespouští souhlasem podmíněné sledování, jedna akce vytváří nejvýše jednu událost, testovací platby se nepletou do ostrých výsledků. Před změnami uložit výchozí hodnoty; cíle růstu stanovit až podle nich.

## G1 — AI export doplnit o zdroje, nikoliv o sliby

**Potvrzený nedostatek:** [llmsFull()](D:/fakturo-master/src/lib/seo/llms.ts:86) exportuje popis, datum a obsah článku, ale nepřidává `post.sources`. Zdroje tedy chybí i u článků, které je mají v HTML.

**Jak:** za příslušný článek exportovat název zdroje, absolutní URL a vysvětlení vztahu k tématu. Pokud je doložená odborná kontrola, uvést i ji a její datum. Zachovat stejné ceny a omezení jako na webu; veřejný HTML obsah zůstává hlavní uživatelskou verzí.

**Ověření:** u článku se zdroji existují stejné odkazy v HTML i `/llms-full.txt`; generování nepřidává soukromá data. U článku bez zdrojů žádné nevymýšlet.

Google výslovně uvádí, že `llms.txt` jeho pozice ani AI viditelnost nezlepšuje. Je možné ho udržovat pro jiné systémy, ale neinvestoval bych do něj většinu rozpočtu. [Oficiální průvodce Google pro AI vyhledávání](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

**AI roboti:** současné obecné `Allow: /` veřejné stránky před OAI-SearchBotem samo neblokuje. OAI-SearchBot je určený pro vyhledávání; GPTBot má jiný účel a jeho nastavení je nezávislé. Případná konkrétní pravidla musí zachovat omezení soukromých cest. Nová uživatelská skupina robotů nemá omylem obejít pravidla `*`. [Dokumentace OpenAI](https://developers.openai.com/api/docs/bots).

Přístup publikovaným robotům ověřit i ve firewallu a logách, nikoliv jen podvržením User-Agentu. Tento audit neprokazuje průchod požadavků ze skutečných IP všech AI služeb.

## S2 — Dokončit pravidla pro neveřejné adresy

**Nález:** [robots.ts](D:/fakturo-master/src/app/robots.ts:8) zakazuje hlavní aplikační cesty bez jazykového prefixu, například `/dashboard`, ale nezahrnuje jejich `/en/dashboard` a další varianty. Přihlášení je chráněné a tato mezera sama o sobě neznamená únik dat.

**Jak:** generovat seznam neveřejných aplikačních cest pro všechny podporované jazyky. Do aplikačního layoutu zvážit explicitní `noindex` jako další vrstvu. Zachovat existující `noindex` registrace, přihlášení i sdílených tokenových stránek. Sdílené dokumenty nedávat do sitemap ani veřejných odkazových seznamů.

Robots.txt není přístupová ochrana. U již indexované URL také samotný zákaz procházení nezaručí odstranění: robot potřebuje přečíst `noindex`, nebo URL musí být skutečně nedostupná. Případnou deindexaci řešit podle konkrétního stavu v Search Console, ne plošným blokem.

**Ověření:** veřejná landing page, CSS/JS a obrázky zůstávají průchozí; všechny jazykové aplikační cesty odpovídají zamýšleným pravidlům. Anonymní návštěvník stále nezíská účetní data. Kontrolovat metadata a HTTP, nikoliv pouze přítomnost řádku v robots.txt.

## S3 — Sjednotit identitu značky a strukturovaná data

**Kde:** [homepage JSON-LD](D:/fakturo-master/src/app/[locale]/page.tsx:445), [seo/product.ts](D:/fakturo-master/src/lib/seo/product.ts:5), [JsonLd](D:/fakturo-master/src/components/seo/JsonLd.tsx), [ProductLanding](D:/fakturo-master/src/components/seo/ProductLanding.tsx).

**Jak:** využít existující `ORGANIZATION_ID` a `SOFTWARE_ID` konzistentně pro tutéž značku a aplikaci. Ceník, název, logo, kontakt a cílové URL držet ve společném zdroji, kde to dává smysl. Oficiální profily v `sameAs` doplňovat jen tehdy, když skutečně patří Fakturu.

`operatingSystem: Web, Android, iOS, Windows, macOS` u webové aplikace upřesnit viditelným vysvětlením prohlížeče/PWA. Výčet kompatibilních systémů sám o sobě nedokládá existenci nativních aplikací v obchodech. Nepřidávat slib Windows vydání.

FAQ ponechat pro čtenáře a podle potřeby jako poctivá strukturovaná data. **Nestavět plán na získání FAQ rozšířených výsledků Googlu:** aktuální dokumentace uvádí ukončení jejich zobrazování od 7. května 2026. [Změny dokumentace Google](https://developers.google.com/search/updates).

**Ověření:** parsovat všechny JSON-LD bloky, porovnat ceny s viditelným ceníkem, zkontrolovat odkazy a identifikátory ve Schema Markup Validatoru a vhodných Google testech. Nevymýšlet `aggregateRating`, recenze ani „speciální AI schema“.

## M3 — Ceník má usnadnit rozhodnutí

**Nález:** [PricingSection](D:/fakturo-master/src/components/PricingSection.tsx:153) opakuje všech 16 položek pro každý tarif, včetně nepodporovaných funkcí zobrazených slabou barvou. Ceny 0/99/249 Kč měsíčně a limit pěti klientů jsou ve společném zdroji konzistentní.

**Jak:** v každé kartě nejprve ukázat 4–5 rozhodujících vlastností a komu tarif pomůže. Například Zdarma: občasná fakturace do pěti klientů; Start: více klientů, evidence a exporty; Pro: automatizace, upomínky a branding. Plnou tabulku zachovat jako přehledné porovnání. Rozdíly vyjádřit i textově a ikonou, ne jen vybledlou barvou.

**Ověření:** rychlé rozhodnutí na mobilu, správně dostupné funkce, čitelný kontrast, srozumitelná celková cena při roční platbě a zachovaný cíl checkoutu. Ceny ani Free limity neměnit bez údajů o nákladech a používání.

## P1 — Výkon a neexistující URL řešit podle měření

**Výkon zatím není změřený:** homepage má ve vzorku přibližně 319 kB nekomprimovaného HTML včetně dat frameworku. To není velikost celého přenosu ani samo o sobě důkaz pomalého webu. [PhoneDemo](D:/fakturo-master/src/components/phone-demo/PhoneDemo.tsx:39) a [AppDemo](D:/fakturo-master/src/components/app-demo/AppDemo.tsx) už zastavují animace mimo viditelnou oblast a respektují omezení pohybu.

**Jak:** změřit mobilní homepage, ceník, generátor a dva obsahové články v PageSpeed Insights a dostupných datech Search Console. Ukládat datum a testovací podmínky. Pokud vyjde problém, zaměřit se na skutečný LCP prvek, hydrataci dem, fonty a velikost JavaScriptu. Statický náhled s pozdějším spuštěním dema je možná úprava, nikoliv předem potvrzená nutnost.

**Cíl:** dobré hodnoty na 75. percentilu reálných návštěv: LCP nejvýše 2,5 s, INP nejvýše 200 ms, CLS nejvýše 0,1. Laboratorní skóre nenahrazuje tato data. [Google Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals).

**Neexistující URL:** vzorová `/seo-audit-neexistujici-stranka` vrátila HTTP 200 s `noindex`; catch-all volá `notFound()`. V Next.js je nutné rozlišit streamovanou odpověď od běžné 404. Prověřit více neplatných URL a stav v Search Console; při skutečném problému zajistit 404 před odesláním úspěšných hlaviček. Zachovat `noindex`, nevracet na všechny neznámé adresy homepage. Jediný vzorek není důkaz indexačního problému celého webu.

Následný `agentic_check.py` z Claude SEO potvrdil HTTP 200 i u nové náhodné neexistující cesty a několika strojových adres pod `/.well-known/`; jiné neexistující cesty vracejí 404. Sjednocení pravdivých HTTP odpovědí proto zůstává konkrétním úkolem P2. Neplyne z něj povinnost vytvářet nové API katalogy nebo OAuth metadata ani důkaz skutečného indexování neexistujících stránek.

**Kde:** [catch-all](D:/fakturo-master/src/app/[locale]/[...rest]/page.tsx:4), [not-found](D:/fakturo-master/src/app/[locale]/not-found.tsx:9), middleware a layouty podle výsledku diagnostiky.

## G2 — Obsah a distribuce pro další růst

Zlepšovat především existující témata, která už mají produktovou návaznost:

| Existující téma | Co doplnit |
| --- | --- |
| Párování plateb z výpisu | Vzorový anonymní CSV soubor, snímek návrhu shod, vysvětlení potvrzení a podporovaných formátů. |
| Předání faktur účetní | Praktický průchod exportem a rozdíly PDF/CSV/ISDOC/UBL na stejné ukázce. |
| Upomínka faktury | Reálné vzory formulací a vysvětlení rozdílu ručního textu a automatizace v Pro. |
| Vzor faktury / generátor | Propojit stažitelný vzor s vyplněním stejného příkladu v generátoru. |
| Srovnání programů | Veřejná metodika, odkazy na tarify, datum kontroly a poctivé omezení vlastního produktu. |

Vytvořit krátké video skutečného průchodu: údaje → položka → PDF → úhrada. Publikovat ho na vlastním skutečném profilu a propojit s odpovídajícím návodem. Vlastní text, titulky a popis pomohou i lidem, kteří video nepřehrají.

Získat první konkrétní případové studie se souhlasem uživatelů: jak fakturovali dříve, co ve Fakturu používají a jaký přínos skutečně zaznamenali. Nabídnout účetním vyzkoušení exportů a sbírat zpětnou vazbu. Žádné hromadné rozesílání ani oslovování se v rámci tohoto dokumentu neprovádělo.

Přesné údaje o produktu na vlastních profilech a skutečné nezávislé zkušenosti mají smysl. Nekupovat falešné zmínky ani odkazy a nevytvářet obsahové kopie jen pro další klíčové slovo. Google doporučuje původní obsah a upozorňuje i na neautentické zmínky v souvislosti s AI vyhledáváním. [Oficiální AI průvodce](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide).

## Pořadí realizace a vyhodnocení

### První týden

- Uložit výchozí hodnoty z dostupné analytiky a Search Console.
- Provést M1/M2: první návštěva, názvy CTA a jedna rychlá ukázka produktu.
- Provést C2: odstranit konkrétní textové nesrovnalosti a nepodložená tvrzení.
- Ověřit dva nejcitlivější daňové články a doplnit jejich podklady.
- Doplnit zdroje do `llms-full.txt`; je to malá navazující oprava, ne samostatná marketingová strategie.

### Následující 2–4 týdny

- Dokončit audit prioritních článků a autorství.
- Podle dat rozhodnout o podobných landing pages, upravit odkazy a případná přesměrování.
- Zkrátit ceník, doplnit měření CTA/checkoutu a otestovat jeho správnost.
- Vyřešit potvrzené mobilní výkonnostní nebo indexační problémy.
- Zkontrolovat Bing a průchod vyhledávacích robotů podle dostupných logů.

### Vyhodnocení po 30 a 90 dnech

| Metrika | Jak ji interpretovat |
| --- | --- |
| Indexace a vybrané canonical | Prioritní stránky jsou dohledatelné pod zamýšlenou URL. |
| Neznačkové dotazy a kliknutí | Zda přicházejí lidé, kteří ještě nehledali přímo Fakturo. |
| První faktura na návštěvu/registraci | Jestli návštěvnost vede k použití produktu. |
| Návrat po 7/30 dnech | Jestli produkt řeší opakovanou potřebu. |
| Zaplacené předplatné a návraty z plateb | Obchodní výsledek podle ověřeného billing stavu. |
| AI citace a doporučené návštěvy | Dvě odlišné veličiny; ne všechny citace vedou ke kliknutí. |
| Mobilní Core Web Vitals | Zkušenost skutečných návštěvníků, pokud je dostatek dat. |

Při malé návštěvnosti nedělat závěr z několika uživatelů nebo jednoho dne. Porovnávat stejné délky období a zohlednit změny kanálů. Růst pozic, citací ani tržeb nelze předem garantovat.

## Co teď nedoporučuji

- Kompletní redesign před vyhodnocením výše uvedených drobných změn.
- Desítky dalších podobných SEO stránek nebo hromadně generované daňové články bez kontroly.
- Další tracker místo dokončení existujícího měření.
- Zvyšovat reklamní rozpočet, dokud není vidět cesta od návštěvy k první faktuře a návratu.
- Prodávat `llms.txt`, FAQ schema nebo jiný jednotlivý soubor jako záruku citování v AI.
- Měnit ceny či Free limity bez znalosti podpory, nákladů a skutečné konverze.

## Oficiální podklady

- [Google: optimalizace pro generativní AI ve vyhledávání](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) — SEO základ, vlastní hodnotný obsah, omezený význam speciálních AI souborů.
- [Google: sjednocení duplicitních URL](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) — přesměrování, canonical a sitemap.
- [Google: Core Web Vitals](https://developers.google.com/search/docs/appearance/core-web-vitals) — výkon a měření zkušenosti.
- [Google: aktuální změny dokumentace](https://developers.google.com/search/updates) — včetně změny podpory FAQ výsledků v roce 2026.
- [OpenAI: přehled robotů](https://developers.openai.com/api/docs/bots) — rozdíly vyhledávání, uživatelských požadavků a trénování.
- [Bing: AI Performance](https://www.bing.com/webmasters/help/ai-performance-9f8e7d6c) — citace a citované stránky v podporovaných AI prostředích.

Dokument vznikl podle ECC postupu `seo` a přímé kontroly Faktura. Nalezená fakta, návrhy a oblasti bez přístupu k měření jsou výslovně rozlišené.
