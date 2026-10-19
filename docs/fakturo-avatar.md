# Faktík — kompaktní podpora

Plovoucí tlačítko a hlavička používají černého Faktíka, upravený
model Cloudee z Avatar Lab. Tlačítko přehrává animaci Cloudeeho už před otevřením
chatu; hlavička používá stejný renderer po otevření. Statický fallback při načítání
a omezeném pohybu používá `public/assistant/faktik.svg`. Model v hlavičce reaguje
na psaní (`listening`) a čekání na odpověď (`thinking`), jinak používá `idle`.
Po otevření chatu nejdřív krátce pozdraví (`greeting`) a potom přejde do `idle`.
Jemné pohupování začíná hned při otevření, i během načítání rendereru.
Profilovky u odpovědí používají samostatný portrét `public/assistant/faktik-profile.png`
s velkýma očima dál od sebe, aby byl obličej čitelný i v malé kruhové ikoně.

Panel má maximálně 344 × 480 px, spouštěcí tlačítko 48 px (na mobilu 44 px).
Respektuje rozměry displeje a bezpečné okraje. Otevření i zavření panelu a změna
ikony jsou animované. Při omezeném pohybu jsou přechody okamžité a avatar statický.

Ovládání zachovává Escape, návrat zaměření, čekání na odpověď a omezený pohyb.
Dashboard i další přihlášené stránky mají pouze jednu plovoucí ikonku Faktíka.
Společné okno má záložky Faktík a Podpora; druhá zachovává formuláře pro podporu,
nápady a zpětnou vazbu přes `/api/support`. Přepínání záložek zachovává rozepsané
zprávy i konverzaci. Veřejný web nadále otevírá přímo chat bez záložek podpory.
Po přijetí celé odpovědi se ukáže její začátek. Odkazy na ceník, registraci a
generátor jsou samostatné prokliknutelné akce.

## Znalosti a modely

Jeden soubor `src/lib/assistant/knowledge.json` obsahuje podklady z překladů
CS, EN, DE, FR, ES, IT, PL, NL, PT, SK a kanonický ceník ze `src/lib/pricing.ts`.
Ukázkoví zákazníci z produktových dem jsou vyloučení. Překlady rozhraní jsou
podklady o produktu, nikoliv skutečná zákaznická data. Soubor zůstává na serveru.

- `npm run assistant:knowledge` obnoví podklady. Zachová ruční záznamy v `custom`.
- Ruční doplnění: `{"locale":"cs","title":"Název","text":"Ověřený obsah","url":"https://fakturo.online/funkce"}`.
- Stejný záznam přidej v dalších jazycích pod jejich `locale`. Chybějící `locale`
  je společný podklad; model odpoví jazykem aktuálního webu.
- Představení Faktura (např. „Co je Fakturo?“), základní návody, ceník, roční ceny, jednotlivé tarify, párování plateb a běžné FAQ se vyřizují bez placeného API. Ceny čtou přímo aktuální `src/lib/pricing.ts`; podklady v `src/lib/assistant/product-help.json` obsahují lokalizované návody a formulace dotazů. Návod není závislý na pořadí FAQ.
- Volný dotaz používá model a až pět vybraných pasáží + skutečný ceník. Do znalostního
  souboru nepatří klíče ani údaje konkrétních zákazníků.

Pokud je nastavený `GEMINI_API_KEY` (nebo `GOOGLE_API_KEY`), chat používá Gemini,
i když je zároveň přítomný `NVIDIA_API_KEY` pro rozpoznávání účtenek. Model určuje
`GEMINI_MODEL`, výchozí je `gemini-3.1-flash-lite`. Proměnné musí být dostupné
ve Vercelu v prostředí Production; po změně proměnných je potřeba nové nasazení.
Bez Gemini klíče může chat nadále použít NVIDIA (`NVIDIA_API_KEY`,
`NVIDIA_CHAT_MODEL`, výchozí `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`).
Každý požadavek modelu dostane základní popis produktu, aktuální ceník, vybrané
podklady a historii rozhovoru. Chyby připojení se nevydávají za neznalost tématu;
HTTP stav chyby Gemini je dohledatelný v serverových logách bez klíčů a obsahu chatu.

NVIDIA chat nemá implicitní přístup k internetu. Volitelné ověřené hledání používá
Gemini Google Search grounding (`GEMINI_API_KEY`, `GEMINI_MODEL`, výchozí
`gemini-3.1-flash-lite`). Bez této konfigurace se zobrazí jasná zpráva o nedostupném
hledání. Hledání dostane samostatný krátký dotaz, nikoliv celý rozhovor a zákaznické
záznamy; odpověď vyžaduje skutečné zdrojové odkazy. Dostupnost konkrétních modelů
pro daný účet je nutné ověřit po nastavení klíčů.

## Návrhy faktur a přístup k účtu

Model smí požádat o veřejné údaje z ARES nebo o omezený přehled vlastních klientů
či faktur. Identitu ověřuje Clerk na serveru; model ani tělo požadavku nemohou
vybrat uživatelské ID. Každý databázový dotaz filtruje `user_id`, počet záznamů
je omezený. Součty různých měn se nesčítají jako jedna částka.

Návrh obsahuje jen odběratele, měnu a položky. Klíče, vlastnictví, bankovní údaje
dodavatele, stav dokladu a příkazy k odeslání nejsou povolené. Neznámé DPH zůstává
v návrhu `null` a editor zachová svůj výchozí údaj k ruční kontrole.

Po kliknutí na **Zkontrolovat a doplnit** se návrh přenese do otevřeného
upravitelného editoru. Respektuje uzamčení vystavených dokladů i omezení měn
plánu. Mimo editor se otevře generátor; přenos přes `sessionStorage` je jednorázový,
platí 30 minut a po načtení se smaže. Při změně zákazníka se vyčistí staré adresní
údaje, které návrh neobsahuje. Faktík nemá žádný nástroj k uložení, vystavení,
platbě, odeslání nebo smazání dokladu. Editor ukáže výzvu ke kontrole.

## Čtení fotek účtenek

`POST /api/expenses/recognize` vyžaduje ověřené přihlášení, placený plán a kvótu.
Přijímá binární JPEG/PNG/WEBP do 3 MB s kontrolou hlavičky. Nelze mu předat
libovolnou URL k načtení. Prohlížeč fotku před odesláním zmenší na max. 1800 px
na delší straně a převede na JPEG. Model nastavuje `NVIDIA_VISION_MODEL`, výchozí
je stejný Nemotron Omni.

Rozpoznání spouští tlačítko ve formuláři, u kterého je informace o zpracování
fotky službou NVIDIA. Ani otevření staršího výdaje samo neposílá uloženou fotku
modelu. Při nedostupnosti API zůstává původní lokální Tesseract (čeština/angličtina).
PDF/HEIC nemají nově implementované serverové vision čtení; jejich dosavadní
nahrávání se nemění.

Odpověď obsahuje původní text, dodavatele, datum vystavení/nákupu, celkovou částku
a měnu. Neznámé nebo nečitelné údaje zůstávají prázdné; nerozpoznaná měna
nepřepíše měnu formuláře. Finanční hodnoty a názvy se nepřekládají a částky se
nedopočítávají. Samostatný překladový model se nezapojuje: chat odpovídá jazykem
webu a OCR zachovává původní dokument. Předvyplnění nepřepisuje ručně vyplněná
pole. Rozpoznání nic neukládá; výdaj se uloží až původním tlačítkem.

## Nastavení provozu

1. V Supabase SQL Editoru aplikuj `supabase/migration16.sql`. Zavádí atomickou
   hodinovou kvótu identity a denní společný limit. Funkci smí volat jen
   `service_role`. Neuchovává rozhovory ani doklady.
2. V zabezpečených proměnných projektu (produkce i požadované preview prostředí)
   nastav nový `NVIDIA_API_KEY`. Nepoužívej prefix `NEXT_PUBLIC_`. Volitelně nastav
   `NVIDIA_CHAT_MODEL`, `NVIDIA_VISION_MODEL`, `FAKTIK_DAILY_LIMIT` (výchozí 200).
   Používají se také stávající Clerk a Supabase serverové proměnné aplikace.
3. Pro webové hledání volitelně přidej Gemini konfiguraci výše.
4. Znovu nasaď projekt. Cloudové proměnné Codexu nejsou proměnné Vercelu.
5. Ověř skutečný dotaz a vzorovou účtenku, včetně nepřihlášené relace a jiného účtu.
   Bez klíče API vrací `MODEL_NOT_CONFIGURED`, při chybějící RPC funkci `MIGRATION_REQUIRED`, při jiné chybě kvóty `QUOTA_UNAVAILABLE`. Rozlišení neodhaluje hodnoty klíčů. Základní znalosti fungují dál. Uživateli se nezobrazuje stará hláška o připravované rozšířené pomoci.

Klíče patří jen do bezpečného nastavení. Klíč sdílený v konverzaci nahraď.
NVIDIA transport má pevný HTTPS host, časový limit a omezený výstup; skrytý
reasoning se nikde nezobrazuje. Odpovědi API mají `Cache-Control: no-store`.

## Ověření

`npm run test:assistant`: 18 testů přímých znalostí, izolace účtů, serverových
klíčů, validace návrhů a vision, kvót, podloženého hledání a limitů těla požadavků.
Modely/databáze jsou v této sadě simulované. TypeScript: `npx tsc --noEmit`;
lint: `npm run lint`. Prohlížečové kontroly zahrnují desktop, mobil, nízký displej,
omezený pohyb, skutečnou cestu základního FAQ a předání návrhu do generátoru.
Reálný NVIDIA/Gemini účet ani produkční migrace zatím v cloudu ověřené nejsou:
chybí bezpečně nakonfigurované klíče a síťové nastavení není publikované.

## Zdrojový kód z druhého účtu — dosud nepřevzatý

Sdílený odkaz: https://chatgpt.com/s/cx_6ad50e372f2481918e3a4a7dd8032b1d

Aktuální cloudová síť načtení odmítla chybou proxy 403. Rozhraní historie úloh
neumí tento sdílený identifikátor načíst jako konverzaci. V návrhu nastavení
prostředí byla přidaná doména `chatgpt.com`, se zachováním ostatních domén.
Návrh vyžaduje uložení a publikování prostředí uživatelem. Samotné uložení návrhu
nepotvrzuje přístup ani načtení odkazu. Všechny ostatní rozpracované funkce
z odkazované úlohy zůstávají neověřené; nevydávat je za převzaté nebo hotové.
Po získání přístupu nebo exportu porovnat a navázat na skutečné změny.

## Licence

Avatar a runtime jsou AGPL-3.0-only. Znění licence, atribuce a odkazy na zdrojový
kód jsou v `public/assistant/`. Tato integrace neuděluje výjimku z podmínek
původní licence; při nasazení a distribuci se musí splnit její požadavky
na zpřístupnění odpovídajících zdrojů.
