# Modely a připojení Faktíka

Modely běží v hostovaném NVIDIA API. Fakturo používá serverové požadavky;
váhy modelů ani API klíče se neposílají do prohlížeče.

Konverzační příprava faktur, nástroje pro účet a potvrzované změny jsou popsané
v [faktik-actions.md](faktik-actions.md).

| Role | Výchozí model | Použití |
| --- | --- | --- |
| Chat | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` | Rozhovor, doplňující otázky, návrhy faktur a povolené nástroje |
| Vision | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` | Údaje z fotografie dokladu |
| Embedding | Výchozí model vyřazen z API; role se nevolá | Místní hledání ve veřejné dokumentaci |
| Rerank | Výchozí model vyřazen z API; role se nevolá | Místní seřazení nalezených podkladů |
| Parse | `nvidia/nemotron-parse` | Rozložení a tabulky ve složitých dokladech |

Konfigurace je na jednom místě v `src/lib/ai/config.ts`; vzor proměnných je
v `.env.ai.example`. Aktivní role používají `NVIDIA_API_KEY`.

Produkční diagnostika potvrdila HTTP 410 pro `nvidia/nemotron-3-nano-30b-a3b`,
`nvidia/llama-nemotron-embed-1b-v2` a `nvidia/llama-nemotron-rerank-1b-v2`.
Omni a Parse ve stejném prostředí uspěly. Chat proto používá Omni a známé
vyřazené vyhledávací modely se přeskakují i v diagnostice a při indexování.
Neověřené náhrady se automaticky nezapínají.

## Nastavení Vercelu

1. V Production musí být dostupný platný `NVIDIA_API_KEY` s přístupem k modelům.
2. `FAKTIK_CHAT_PROVIDER=nvidia` je výchozí. Přítomnost Gemini klíče na tom nic
   nemění. Výslovné `FAKTIK_CHAT_PROVIDER=gemini` umožní použít Gemini pro chat;
   při chybě se neposílají zákaznická data automaticky jinému poskytovateli.
3. Modely jednotlivých rolí lze přepsat proměnnými z `.env.ai.example`.
   Nastavené názvy mají přednost před výchozími. Výjimkou je původní vyřazený
   chat `nvidia/nemotron-3-nano-30b-a3b`, který se automaticky mapuje na Omni
   i při starém `NVIDIA_CHAT_MODEL` ve Vercelu. Ostatní vlastní modely se nemění.
4. Pro kontrolu limitů je nutná stávající funkce z `supabase/migration16.sql`
   a serverové připojení k Supabase. Samotný funkční NVIDIA klíč tento krok
   nenahrazuje. Při nedostupnosti kontroly limitů jsou veřejná AI volání zastavená.
5. Po změně proměnných proveď nové nasazení.

Počet dotazů omezuje stávající hodinový a denní rozpočet. Jedna konverzační
interakce může obsahovat několik modelových volání (vyhledání, řazení, odpověď,
případně zpracování nástroje). Limity a dostupné kredity NVIDIA účtu se uplatňují
samostatně; integrace neslibuje neomezený bezplatný provoz.

## Znalostní báze a index

Přímé návody a ceník se nadále vyřizují bez modelového volání. Výchozí hledání
podkladů běží místně, bez Embedding a Rerank API. Chat dostane místně vybrané
pasáže, popis produktu, kanonický ceník a historii rozhovoru. Vyřazení
vyhledávacích modelů neblokuje rozhovor ani přípravu návrhů faktur.

Volitelné vektorové hledání lze znovu zapnout až po nastavení a ověření dostupných
modelů v `NVIDIA_EMBEDDING_MODEL` a `NVIDIA_RERANK_MODEL` a odstranění
`FAKTIK_RETRIEVAL=local`. Jeho postup:

1. Načte se index pro jazyk stránky a model Embedding.
2. Dotaz se převede na vektor a vyberou se nejbližší veřejné pasáže.
3. Rerank seřadí nejvýše 12 pasáží; chat dostane nejvýše 5.
4. Chat navíc dostane popis produktu, kanonický ceník a historii rozhovoru.

`npm run build` spustí přípravu indexů přes `prebuild`, pokud je dostupný NVIDIA
klíč, aktivní model Embedding a zapnuté indexování. Indexy pro všech deset jazyků jsou v `.faktik-index/*.json.gz`, mají otisk
obsahu i název modelu a přibalí se do příslušných serverových funkcí. Platné
indexy se obnovují z `.next/cache/faktik-index`, pokud build cache existuje.
Změna podkladů nebo modelu způsobí přepočítání. Indexy nejsou v Gitu ani v public.

- `npm run assistant:index` vygeneruje indexy ručně a při chybě vrátí nenulový stav.
- `FAKTIK_INDEX_ON_BUILD=0` vypne automatické indexování při sestavení; vzor
  prostředí ho má vypnuté do ověření náhradního modelu.
- `FAKTIK_INDEX_REQUEST_INTERVAL_MS` nastavuje odstup mezi indexovacími voláními;
  výchozí hodnota 2000 ms omezuje počáteční zátěž zkušebního API.
- `FAKTIK_RETRIEVAL=local` vypne externí Embedding a Rerank.
- Pokud index chybí nebo je zastaralý, použije se místní hledání a Rerank.
  Pokud pomocný model selže, chat pokračuje s místními podklady.
- Při prvním nasazení se dokumentace indexuje dávkami po 32 pasážích. Počáteční
  sestavení proto používá API volání; při vyčerpání limitu indexace skončí a
  nasazení pokračuje s místním hledáním.

Index obsahuje pouze veřejné produktové podklady. Zákaznická data a výsledky
ARES ani nástrojů nad účtem se do něj neukládají.

## Doklady

Běžné tlačítko ve výdajích používá Omni. **Podrobně přečíst složitý doklad**
nejprve použije Parse pro text a tabulky a pak Omni pro ověřované pole dodavatele,
data, částky a měny. Podpora je v tomto kroku pro fotografie/snímky dokladů
(JPEG, PNG, WebP); přímé čtení PDF není přidané. Nahrávání PDF jako přílohy zůstává.

Obě cesty zachovávají existující přihlášení, oprávnění tarifu, omezení velikosti,
kontrolu limitů a místní zálohu Tesseract. Vrácený název `markdown_bbox` se používá
jen k parsování dat; žádná modelová funkce se nespouští. Neznámé údaje zůstávají
prázdné a uživatel je před uložením zkontroluje.

## Diagnostika

Správce má v **Nastavení → Připojení Faktíka a kontrola AI** přehled modelů,
poskytovatele a znalostní báze pro aktuální jazyk. Tlačítko kontroly volá aktivní
role s malými zkušebními daty a umělým ukázkovým dokladem. Vyřazené modely
označí stavem `RETIRED` bez požadavku na API. Výsledky rozlišují
chybějící konfiguraci/přístup, limit a chybu poskytovatele. Supabase je vykázaná
samostatně, aby se chyba migrace nezaměňovala s nefunkčním AI modelem.
U selhání modelu správce vidí také HTTP stav nebo rozlišení timeoutu,
síťové chyby, neplatné odpovědi a uříznutého výstupu; kontrola ukáže i dobu volání.
Text chyby od poskytovatele, konverzace ani klíč se do výsledku nepřenášejí.

Stránka a POST `/api/assistant/diagnostics` jsou pouze pro přihlášeného správce
s ověřeným primárním e-mailem. Diagnostika nepřenáší zákaznické doklady a nevrací
klíče. Při chybě migrace může správce výslovně spustit omezené API testy nezávisle
na databázi; při hlášeném vyčerpání rozpočtu se testy nespustí.

Stejnou kontrolu poskytuje `npm run ai:check` v prostředí s `NVIDIA_API_KEY`.
CLI kontroluje jen poskytovatele, databázovou funkci je nutné ověřit v aplikaci.

`NOT_READY` typicky znamená chybějící klíč, neplatný název modelu nebo HTTP
401/403/404/410. HTTP 410 se navíc označí důvodem `MODEL_RETIRED` a v diagnostice
stavem `RETIRED`. `RATE_LIMIT` odpovídá limitu. `PROVIDER_ERROR` znamená chybnou odpověď
nebo nedostupný transport. Logy obsahují pouze model a stav, nikoliv klíč,
konverzaci nebo dokument. Při neúspěšné diagnostice ověř také nasazený commit a
dostupnost konkrétního modelu v NVIDIA účtu.

Chat rozlišuje chyby nastavení místo jedné obecné výzvy ke zkoušení později:

| Kód odpovědi `/api/assistant/chat` | Co ověřit |
| --- | --- |
| `MODEL_NOT_CONFIGURED` | Vybraný `FAKTIK_CHAT_PROVIDER` a jeho API klíč v prostředí nasazení |
| `NOT_READY` | Přístup k nastavenému modelu, správný název modelu a platný klíč |
| `MIGRATION_REQUIRED` | Funkci `consume_faktik_quota` z migrace 16 ve správném Supabase projektu |
| `QUOTA_UNAVAILABLE` | Serverové připojení k Supabase a oprávnění volat funkci limitů |

Z chybového kódu samotného nelze ověřit stav produkce. Výsledek kontroly modelů
a Supabase v administraci je potřeba vyhodnotit odděleně. Chyby limitů se
neobcházejí přímým voláním modelu.

Gemini zůstává volitelným poskytovatelem ověřeného webového hledání přes Google
Search (`GEMINI_API_KEY`, případně `GOOGLE_API_KEY`). NVIDIA chat bez tohoto
nástroje neprohlašuje, že prohledal internet.

Rozhraní modelů vycházejí z oficiálních příkladů NVIDIA:
[RAG Blueprint](https://github.com/NVIDIA-AI-Blueprints/rag) a
[Parse + Omni](https://github.com/NVIDIA-NeMo/Nemotron/tree/main/usage-cookbook/Nemotron-3-Nano-Omni/doc-intelligence-with-parse).
