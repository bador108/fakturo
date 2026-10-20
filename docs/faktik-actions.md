# Úkoly v aplikaci přes Faktíka

Faktík rozlišuje návod od příkazu. „Vytvoř mi fakturu“ začne sběrem údajů;
nevrací obecné FAQ o generátoru. Tato úvodní odpověď funguje bez modelového
volání ve všech deseti jazycích, včetně běžných zdvořilých otázek a pozdravů
například „Čau vystavíš mi fakturu?“. Předchozí pozdrav nebo produktová otázka
neblokuje nový požadavek. Již zadaný klient, položky, částka a DPH se předají
modelu a nezahodí se opakováním úvodních otázek. Při dalších krocích model dostává ověřený
stav přihlášení ze serveru, nikoliv z tvrzení v chatu.

Faktík se ptá na jeden chybějící údaj v každé odpovědi. U faktury začne klientem,
pokračuje popisem položek, množstvím/částkou, měnou a údaji o DPH. Známé údaje
z historie, zvoleného klienta a zobrazeného konceptu používá dál. Neúplný návrh
modelu vyvolá otázku na další údaj, nikoliv obecnou chybu nebo smyšlenou hodnotu.
U výdaje začne dodavatelem a doplní účel, částku, měnu a datum. Měnu ani datum
nepřebírá pouze z výchozího nastavení aplikace; volitelný popis lze přeskočit.

## Dočasná paměť chatu

Zavření chatu, přechod mezi stránkami a obnovení stránky zachovají konverzaci
i rozepsanou zprávu. Paměť patří ověřenému účtu a aktuální záložce (`sessionStorage`),
platí dvě hodiny od poslední aktivity a lze ji vymazat tlačítkem **Nový chat**.
Načtení historie ani pravidelná kontrola přihlášení tuto dobu neprodlužují.
Přepnutí nebo odhlášení účtu paměť vymaže; při dočasné chybě ověření je historie
skrytá a může se obnovit až po ověření stejného účtu. Prohlížeč může obnovit
sessionStorage při obnovení záložky, proto se doba platnosti ověřuje vždy.

Paměť je omezená na 40 zpráv a 150 tisíc znaků včetně návrhů. Model dostává
nejvýše 24 posledních zpráv do 19 tisíc znaků. Potvrzovací tokeny se modelu
neposílají. Čekající potvrzení nadále podléhá serverové platnosti 10 minut,
vlastnictví a ochraně před opakováním. Dokončené, zrušené a nejisté akce se po
otevření znovu nenabízejí; jejich token se odstraní. Po obnovení stránky během
probíhající změny se vyžádá kontrola výsledku v aplikaci, změna se neopakuje.

## Faktura

1. Uživatel zadá odběratele, položky, částku a měnu. Server vždy ověří klienta
   v přihlášeném účtu podle jeho ID, IČO nebo názvu. Uložené kontaktní údaje
   mají přednost před modelovým odhadem. Při více shodách se vyžádá upřesnění;
   nový klient potřebuje IČO nebo adresu. Českou firmu lze dohledat v ARES.
2. Vrátí kontrolovatelný návrh. Neznámé plátcovství a sazby DPH zůstávají `null`
   a vyvolají konkrétní doplňující otázku, nikoliv tvrzení o dokončené faktuře.
3. **Zkontrolovat a doplnit** otevře přihlášenému uživateli `/invoices/new`
   s jeho profilem dodavatele. Veřejný návštěvník pokračuje do generátoru.
   Předání návrhu přes sessionStorage je jednorázové, na 30 minut a u účtu
   vázané na jeho identitu. Návrh se nevnucuje do již otevřené jiné faktury.
4. Má-li přihlášený uživatel výchozí (nebo jediný) profil dodavatele a výslovně uvedené údaje
   o DPH, může rovnou potvrdit uložení **konceptu** v chatu. Před potvrzením se
   zobrazí odběratel, položky, částky, měna, DPH a data. Neznámé DPH tento krok
   nepovolí; lze je doplnit v další zprávě nebo v editoru. U neplátce jsou sazby nula.
   Chybějící dodavatel vyvolá vysvětlení a odkaz do nastavení. U platného návrhu
   má uložení jedinou potvrzovací kartu, bez konkurenčního tlačítka nového editoru.
5. Po uložení odkaz vede na vytvořený koncept, aby další kontrola nevytvářela
   duplicitní novou fakturu. Vystavení a právní kontrola zůstávají v editoru.

Model nikdy nevybírá vlastníka, dodavatele, jeho bankovní účet ani číslo nové
faktury. Uložení tyto hodnoty doplní z ověřeného účtu a stávající číselné řady.
Omezení tarifu a cizích měn zůstávají v původním fakturačním API.

## Čtení a přehledy

Nástroj `read_account` zpřístupňuje vlastní faktury, klienty, výdaje, fakturační
souhrny, profil účtu, pravidelnou fakturaci, šablony a oznámení. Všechny dotazy
mají pevně vybrané sloupce, ověřeného vlastníka a limit. Model nemůže zadat SQL,
tabulku, URL, HTTP metodu ani uživatelské ID.

Seznamy vrací nejvýše 25 položek a informaci o zkrácení. Detail vlastní faktury
obsahuje i položky potřebné k úpravě konceptu. Souhrn počítá vystavené, zaplacené
a nezaplacené faktury na serveru odděleně podle měn; stejně jako přehled aplikace
vynechává koncepty, storna, nabídky a DDPP. Jde o částky dokladů, nikoliv daňový zisk.
Podporuje aktuální/předchozí měsíc, rok a vše. Při více než 1000 záznamech je
částkový souhrn označený jako neúplný. Výdaje respektují Start/Pro, pravidelné
faktury a šablony Pro.

### Výdaje a podklady k daním

`expense_summary` počítá evidované výdaje na serveru podle měny a uložené
kategorie. `tax_inputs` připraví podklady z vlastních faktur a výdajů: zaplacené
a nezaplacené faktury bez DPH (`subtotal`) a evidované částky výdajů. Zahrnuje
jen faktury a opravné doklady, zachovává záporné opravy a odděluje měny.
Oba přehledy respektují Start/Pro, vynechávají budoucí data a uvádějí neúplnost
při omezení na posledních 1000 záznamů každého zdroje.

Období odpovídá datu vystavení faktury nebo evidenci výdaje. Stav „zaplaceno“
neprokazuje datum přijetí platby. Tyto podklady tedy nejsou peněžní deník,
daňový základ ani potvrzení daňové uznatelnosti. Odkaz **Daně** otevře stávající
kalkulačku, kde uživatel zkontroluje zemi a další vstupy. Faktík nepodává
přiznání ani neplatí daň.

Běžné požadavky „Kolik mám výdajů tento měsíc?“ a „Připrav mi podklady k daním“
se vyřizují bez jazykového modelu, po ověření přihlášení a limitu. Údaje vznikají
výhradně z nástroje nad účtem. Obecné návody napříč funkcemi jsou v
`src/lib/assistant/feature-help.json`; příklady dotazů a úloh jsou v
[faktik-scenarios.md](faktik-scenarios.md). Návrhy otázek v chatu odpovídají
aktuální stránce aplikace a jen vyplní zprávu k odeslání.

Běžné příkazy k výpisu vlastních klientů jsou v deseti jazycích obsloužené
přímo z backendu bez volání jazykového modelu. „Další klienti“ načte následující
stránku. Řazení je stabilní podle názvu a ID, počet výsledků odpovídá filtru;
nástroj pro klienty podporuje `offset` a vrací `next_offset`.

Chat se při změně účtu vymaže. Před posláním historie a po přijetí odpovědi se
ověří identita session; vrácení do záložky nejprve skryje starou historii.
Hlavička `x-faktik-conversation-scope` slouží jako podmínka identity konverzace,
nikoliv jako přihlášení. Při neshodě se vrací `SESSION_CHANGED` bez volání modelu.

## Změny po potvrzení

Pevný seznam 19 operací zahrnuje:

- Vytvoření, úpravu a smazání klienta.
- Vytvoření, úpravu a smazání výdaje.
- Uložení nového konceptu a úpravu existujícího konceptu faktury.
- Evidenci zaplacení/nezaplacení, kopii faktury do konceptu, smazání konceptu
  a odeslání vystavené faktury e-mailem.
- Pozastavení, obnovení a smazání pravidelné fakturace.
- Vytvoření a smazání šablony položky a nastavení upomínek.

Opravy vystavených dokladů, daně, předplatné, profily dodavatele, importy,
exporty a bankovní soubory mají přímé odkazy na odpovídající stránky a formuláře.
Faktík neprovádí bankovní převody; označení „zaplaceno“ je evidence již přijaté
platby. Při více shodách má vyjasnit konkrétní záznam před návrhem změny.

Každá změna musí projít kartou **Potvrdit změnu**. Textové „ano“ není volání
exekučního endpointu. Návrh má HMAC podpis, uživatele, náhodný identifikátor,
platnost 10 minut a otisk aktuálního cílového záznamu. U nové faktury otisk zahrnuje
i vybraného uloženého klienta a dodavatele. Po změně cíle se odmítne.
Klíč se odvozuje ze stávajícího `CLERK_SECRET_KEY`, případně serverového
`SUPABASE_SERVICE_ROLE_KEY`; není potřeba nový klíč ani další migrace.

`POST /api/assistant/execute` kontroluje původ požadavku, přihlášení, podpis,
expiraci, vlastnictví, tarif a aktuální stav záznamu. Před změnou atomicky vloží
unikátní hash operace do existující soukromé tabulky `faktik_usage` z migrace 16.
Stejnou kartu tak nelze použít podruhé ani přes jinou instanci Vercelu.
Tokeny se neposílají modelu a rozhovory se neukládají do databáze; dočasná
paměť záložky je popsaná výše.

Operaci provede konkrétní existující handler Faktura. Tím zůstávají zachované
kontroly tarifu, číslování, uzamčení dokladů a původní odesílání PDF. Příjemce
e-mailu musí být výslovně v zadání nebo uložený na vlastní faktuře. Chyba či
nejistý výsledek není hlášený jako úspěch a nevede k automatickému opakování.

## Ověření

`npm run test:assistant` pokrývá konverzace, přihlášení, cizí záznamy, zápisy před
potvrzením, podpisy, expiraci, souběžné použití jedné karty, chybné částky, DPH,
adresáty a dispatch všech operací. Používá simulované modely a databázi.
Kontrola chatu v `/settings/ai` nyní testuje skutečný kontrakt odpovědi asistenta
s přihlášeným kontextem a přirozenou otázkou ze screenshotu, nikoliv jen jednoduché `{"ok":true}`.
Prázdné nepoužité reference v odpovědi modelu se považují za chybějící; neplatná
neprázdná ID, částky, daně a operace nadále neprojdou validací. Chyby chatu se
logují jako kód, bezpečný typ chyby a případný HTTP stav, bez textu konverzace
nebo odpovědi poskytovatele. Správce ve Vercelu vidí v nastavení AI také nasazený commit.

## Volba postupu a bezplatný začátek

Implementace používá stávající NVIDIA API a nepřidává placenou službu ani závislost
na agentním frameworku. Model řeší porozumění volnému zadání; autorizace,
výběr uloženého klienta, potvrzení a zápis jsou pevně řízené serverem.
Bezplatné kredity/kvóty poskytovatele nejsou garance neomezeného provozu.

Ověřené oficiální zdroje pro tento postup:

- [Vercel AI SDK: agents vs. workflows](https://github.com/vercel/ai/blob/main/content/docs/03-agents/01-overview.mdx)
  doporučuje explicitní workflow pro opakovatelné výsledky; agent je nedeterministický.
- [Vercel: omezení počtu kroků](https://github.com/vercel/ai/blob/main/content/docs/03-agents/04-loop-control.mdx)
  odpovídá omezené smyčce asistenta a rozpočtu volání.
- [Google GenAI: function calling](https://github.com/googleapis/python-genai#function-calling)
  odděluje modelový požadavek na nástroj, jeho provedení aplikací a výsledek.
- [NVIDIA Omni: hostovaný příklad](https://github.com/NVIDIA-NeMo/Nemotron/tree/main/usage-cookbook/Nemotron-3-Nano-Omni/doc-intelligence-with-parse)
  dokládá současné rozhraní a bezplatný Developer účet; ne neomezenou produkční kvótu.

Další kandidát pro řízené porovnání je
[`nvidia/nemotron-3.5-lightning-30b-a3b`](https://github.com/NVIDIA-NeMo/Nemotron/tree/main/usage-cookbook/Nemotron-3.5-Lightning/OpenScaffoldingResources),
jehož oficiální příklad dokumentuje nativní nástroje na hostovaném endpointu.
Dokud není ověřený s produkčním klíčem, jeho dostupnost, čeština a latence,
nenahrazuje automaticky fungující Omni. Gemini zůstává výslovnou alternativou;
žádná změna poskytovatele ani předávání dat mezi nimi se neprovádí skrytě.
