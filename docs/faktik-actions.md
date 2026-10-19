# Úkoly v aplikaci přes Faktíka

Faktík rozlišuje návod od příkazu. „Vytvoř mi fakturu“ začne sběrem údajů;
nevrací obecné FAQ o generátoru. Tato úvodní odpověď funguje bez modelového
volání ve všech deseti jazycích. Při dalších krocích model dostává ověřený
stav přihlášení ze serveru, nikoliv z tvrzení v chatu.

## Faktura

1. Uživatel zadá odběratele, položky, částku a měnu. Faktík může dohledat
   uloženého klienta nebo českou firmu v ARES a doptá se na chybějící údaje.
2. Vrátí kontrolovatelný návrh. Neznámé plátcovství a sazby DPH zůstávají `null`.
3. **Zkontrolovat a doplnit** otevře přihlášenému uživateli `/invoices/new`
   s jeho profilem dodavatele. Veřejný návštěvník pokračuje do generátoru.
   Předání návrhu přes sessionStorage je jednorázové, na 30 minut a u účtu
   vázané na jeho identitu. Návrh se nevnucuje do již otevřené jiné faktury.
4. Má-li přihlášený uživatel výchozí profil dodavatele a výslovně uvedené údaje
   o DPH, může rovnou potvrdit uložení **konceptu** v chatu. Před potvrzením se
   zobrazí odběratel, položky, částky, měna, DPH a data. Neznámé DPH tento krok
   nepovolí; zůstává kontrola v editoru. U neplátce jsou sazby nula.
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
platnost 10 minut a otisk aktuálního cílového záznamu. Po změně cíle se odmítne.
Klíč se odvozuje ze stávajícího `CLERK_SECRET_KEY`, případně serverového
`SUPABASE_SERVICE_ROLE_KEY`; není potřeba nový klíč ani další migrace.

`POST /api/assistant/execute` kontroluje původ požadavku, přihlášení, podpis,
expiraci, vlastnictví, tarif a aktuální stav záznamu. Před změnou atomicky vloží
unikátní hash operace do existující soukromé tabulky `faktik_usage` z migrace 16.
Stejnou kartu tak nelze použít podruhé ani přes jinou instanci Vercelu.
Tokeny se neposílají modelu a neukládají se rozhovory.

Operaci provede konkrétní existující handler Faktura. Tím zůstávají zachované
kontroly tarifu, číslování, uzamčení dokladů a původní odesílání PDF. Příjemce
e-mailu musí být výslovně v zadání nebo uložený na vlastní faktuře. Chyba či
nejistý výsledek není hlášený jako úspěch a nevede k automatickému opakování.

## Ověření

`npm run test:assistant` pokrývá konverzace, přihlášení, cizí záznamy, zápisy před
potvrzením, podpisy, expiraci, souběžné použití jedné karty, chybné částky, DPH,
adresáty a dispatch všech operací. Používá simulované modely a databázi.
Kontrola chatu v `/settings/ai` nyní testuje skutečný kontrakt odpovědi asistenta
s přihlášeným kontextem, nikoliv jen jednoduché `{"ok":true}`.
