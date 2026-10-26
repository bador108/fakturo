# Ověření Faktura pomocí Claude SEO

**Datum:** 22. října 2026. Použitý zdroj: [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo), verze 2.5.0, commit `6be93f45064ffbadced572b5d5c95f55fd263af0`.

## Závěr

Nová kontrola potvrzuje hlavní doporučení z [plánu marketingu, SEO, AIO a GEO](D:/fakturo-master/docs/marketing-seo-aio-geo-plan-2026-10-22.md). V sitemapě a jazykových odkazech se nepotvrdil blokující problém. Před další výrobou SEO stránek má přednost první návštěva, důvěryhodnost obsahu a vyhodnocení překryvu současných vstupních stránek.

Nejkonkrétnější technický bod k dopracování je nekonzistentní odpověď pro neexistující URL: některé vracejí HTML s HTTP 200. Nejde o důkaz, že jsou neexistující stránky indexované. Kontrola má vést k pravdivé 404 odpovědi a ověření stavu v Search Console.

Instalace je popsaná v [claude-seo.md](D:/fakturo-master/docs/claude-seo.md). Během tohoto ověření se neměnil kód webu, nevytvářely účty a neprováděly platby ani odesílání e-mailů.

## Co se použilo

Postupy `seo-page`, `seo-technical`, `seo-schema`, `seo-sitemap`, `seo-hreflang` a `seo-geo`; pro kontrolu práce v prohlížeči a HTTP přístupu také nástroje z oblasti agent readiness.

| Provedená kontrola | Skutečný výsledek |
| --- | --- |
| `doctor --json` | `ready: true`, `browser_ready: true`, Python 3.14, runtime 2.5.0, bez hlášených důvodů nefunkčnosti. |
| `fetch_page.py` | Homepage stažená přes HTTP 200 do lokálního HTML. |
| `parse_html.py` | Homepage má jeden H1, vlastní canonical, 11 jazykových alternativ a čtyři validně parsovatelné JSON-LD bloky. |
| `metadata_template.py` | U titulku a popisu homepage nástroj nenašel opakující se šablonovou formulaci. Jde o heuristiku jednoho páru textů, nikoliv hodnocení celého webu. |
| `sitemap_discovery.py` | Platná sitemap nalezená přes robots.txt, bez varování. Neexistující záložní názvy sitemap mají 404 a nejsou vadou. |
| Nezávislé ověření celé sitemap | 122 jedinečných HTTPS URL, všechny HTTP 200, canonical souhlasí, žádná `noindex`. |
| Úplná kontrola jazykových vazeb | U 86 lokalizovaných URL souhlasí HTML a XML alternativy, návratové a vlastní odkazy. Zbývajících 36 URL je český blog s články a kalkulačka. |
| `agent_ux_check.py` | Browserový render a accessibility tree dostupné; z 88 interaktivních uzlů nebyl žádný bezejmenný. Statická kontrola nenašla chybně napodobená tlačítka přes `div onclick`. |
| `capture_screenshot.py` | Skutečný mobilní snímek z izolovaného Chromia: automatický výběr země zabírá prakticky celou první obrazovku. |
| `agentic_check.py` | Veřejný obsah je čitelný bez přihlášení, robots.txt a oba llms soubory dostupné. Nalezené HTTP 200 na části neexistujících cest. |

U kontroly všech 122 URL zůstal původní výstup v historii nástroje. Lokálně je zachován souhrn s tímto omezením; netvrdíme, že se uložily jednotlivé HTTP odpovědi. Parser porovnával normalizované adresy a názvy atributů bez ohledu na velikost písmen, aby správně rozpoznal také React atribut `hrefLang`.

## Co doplnit do plánu

Aktualizace 25. 10.: implementaci odpovědi 404 před streamováním layoutu a navazující obsahové změny popisuje `docs/seo-improvements-2026-10-25.md`. Níže zůstává původní nález a plán z 22. října; tehdejší catch-all stránku později nahradil route handler.

### 1. Sjednotit skutečné 404 odpovědi

**Pozorování:** nový jednorázový neexistující název a několik neexistujících adres pod `/.well-known/` vrátily HTML s HTTP 200. Naopak alternativní názvy sitemap a `/index.md` vracejí 404. Chování tedy není stejné pro všechny cesty.

**Kde:** [catch-all](D:/fakturo-master/src/app/[locale]/[...rest]/page.tsx), [not-found](D:/fakturo-master/src/app/[locale]/not-found.tsx), [middleware](D:/fakturo-master/src/middleware.ts) a související layouty. Stávající catch-all už volá `notFound()`; před úpravou určit, kdy se odešlou hlavičky streamované odpovědi.

**Jak:** otestovat reprezentativní neexistující cesty v češtině i jiných jazycích a strojové `/.well-known/` cesty. Pro neexistující zdroje vracet 404 místo úspěšné HTML odpovědi. Nevytvářet API katalog, OAuth server nebo obchodní protokol pouze proto, aby zmizelo varování nástroje.

**Závislost a ověření:** nejdřív zachytit HTTP chování a stav v Search Console, pak zvolit nejmenší opravu. Považovat za dokončené, když nové neexistující URL vracejí 404 a existující marketingové i chráněné cesty zachovají správné chování. Oprava selhala, pokud se neznámá URL jen přesměruje na homepage nebo se rozbije lokalizace či přihlášení.

**Priorita:** P2 v celkovém produktovém plánu; není doloženo zablokování indexace existujících stránek. Upstream skript označuje HTTP nález jako P1, ale jeho označení samo nedokládá obchodní nebo rankingový dopad.

### 2. Udržet první návštěvu mezi prioritami

Mobilní snímek potvrzuje M1 z původního plánu. Skórovací skript může správně pojmenované ovládací prvky hodnotit dobře, a přesto návštěvník nevidí nabídku produktu. Strukturní přístupnost není měření konverze.

**Jak:** ponechat explicitní volbu země v navigaci a zeměpisné údaje řešit až při jejich potřebě. Změnu vyhodnotit přes první dokončenou fakturu, nikoliv jen kliknutí.

### 3. Nepřidávat nové povinnosti podle každého upozornění

- Prázdný `alt` u dekorativního kurzoru nebo loga uvnitř už pojmenovaného prvku není automaticky chyba. Parser našel i popisný alternativní text u ukázky faktury; není potřeba plošně vyplňovat všechny obrázky klíčovými slovy.
- Absence samostatné Markdown verze homepage je informativní. Hlavní obsah je v serverovém HTML; nevznikl prokázaný problém čitelnosti.
- WebMCP a další protokoly pro transakční agenty nejsou pro současnou veřejnou landing page nutnost. Jejich absence nedokládá špatné SEO.
- Obecná pravidla robots.txt neblokují AI vyhledávací roboty na kořeni webu. To neprokazuje přístup ze skutečných IP služeb ani budoucí citace.
- `priority` a `changeFrequency` v sitemap můžeš později odstranit jako údržbu. Google je ignoruje; jejich přítomnost není indexační vada.
- Doporučené minimální počty slov, anglická čitelnost a korelace zmínek značek nejsou závazné podmínky české produktové stránky.

## Důkazy a hranice

Lokální důkazy v ignorované složce `output/audit/claude-seo`:

- `runtime-doctor.json` — stav instalace.
- `home.html`, `home-parsed.json`, `metadata-template.json` — stažení a analýza homepage.
- `sitemap-discovery.json`, `review-summary.json` — zjištění sitemap a souhrn úplné nezávislé kontroly.
- `agent-ux.json`, `agentic.json` — struktura prohlížeče a HTTP diagnostika.
- `screenshots/fakturo_online_mobile.png` — mobilní první návštěva.

Nebyly připojené účty GSC/GA4/Bing ani placené datové služby. Nebyly změřené reálné Core Web Vitals nebo skutečné citace v AI odpovědích. Výstup proto neobsahuje celkové „SEO skóre“, tvrzení o pozicích ani záruku růstu návštěvnosti.

Nový balíček rozšířil ověření; nepotvrdil potřebu začít SEO celé znovu. Další práce má pokračovat podle priorit původního plánu a podle dat, která dosud nejsou k dispozici.
