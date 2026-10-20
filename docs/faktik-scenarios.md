# Faktík: otázky, úkoly a skutečné hranice

Ověřeno proti stránkám, tarifům a API v repozitáři 20. října 2026. Katalog není seznam plánovaných funkcí. Příklady níže jsou zadání pro uživatele a kontrolu chování; jejich uvedení neprovádí žádnou akci nad účtem.

Veřejná nápověda je v `src/lib/assistant/feature-help.json`, rozhraní v `feature-help.ts`. Čeština má 46 témat, dalších devět jazyků po 19 společných tématech. Ceny dosazuje modul ze `src/lib/pricing.ts`. Jazyky jsou `cs/en/de/fr/es/it/pl/nl/pt/sk`; jazyk rozhraní neurčuje daňovou zemi účtu.

## Jak číst scénáře

| Značka | Očekávaný postup |
| --- | --- |
| Nápověda | Veřejná obecná odpověď s odkazem, bez čtení soukromého účtu. Přesné FAQ fungují bez jazykového modelu. |
| Čtení | Přihlášený účet, kontrola oprávnění a skutečné načtení vlastních dat. Bez změny záznamů. Částky se nesmí vymýšlet. |
| Potvrzení | Nejdřív upřesnění a kontrolovatelný návrh, potom karta **Potvrdit změnu**. Samotné textové „ano“ změnu nevykoná. |
| Formulář | Faktík vysvětlí postup a otevře správnou stránku; konkrétní operaci dokončí uživatel ve stávajícím formuláři. |

`questions` v katalogu obsahují obecné otázky a krátká témata. Příkazy s konkrétními údaji a otázky typu „Kolik mám výdajů?“ patří do nástrojů účtu; nejsou statické FAQ. `examples` mohou ukazovat takové úkoly, ale nesmějí sloužit jako přesné aliasy pro veřejnou odpověď.

## Výdaje, účtenky a čtení dokladů

Výdaje, jejich souhrny, přílohy a čtení účtenek vyžadují Start nebo Pro. Chat vytvoří či změní výdaj z textových údajů po potvrzení; nahrání souboru a OCR patří do stránky Výdaje.

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 1 | „Co umíš? S čím mi pomůžeš?“ | Nápověda: konkrétní příklady faktur, klientů, výdajů, souhrnů a podkladů k daním; pojmenovat potvrzení a formuláře. |
| 2 | „Jak zadám nový výdaj?“ | Nápověda: dodavatel, částka, měna, datum, kategorie; odkaz `/expenses`. |
| 3 | „Přidej výdaj: Papírnictví, kancelářské potřeby, 480 CZK, 20. října 2026.“ | Potvrzení: `create_expense`; chybějící či nejasné údaje doplnit, teprve poté uložit. |
| 4 | „Oprav částku u výdaje od Papírnictví z 20. října na 450 CZK.“ | Čtení a potvrzení: vybrat vlastní záznam, při více shodách upřesnit, `update_expense`. |
| 5 | „Smaž ten vybraný duplicitní výdaj.“ | Potvrzení: konkrétní vlastní ID, `delete_expense`; neodvozovat výběr jen ze slova „ten“. |
| 6 | „Jak přiložím PDF účtenku?“ | Nápověda/formulář: `/expenses`; příloha do 8 MB, PDF se neslibuje jako přímé chatové OCR. |
| 7 | „Jak přečtu účtenku z fotky?“ | Nápověda: JPEG/PNG/WebP ve Výdajích, přečíst a před uložením zkontrolovat dodavatele, datum, měnu a částku. |
| 8 | „Co dělá podrobné čtení složitého dokladu?“ | Nápověda: pomůže se strukturou složitého obrázku, výsledek stále vyžaduje kontrolu. Spustit ve formuláři. |
| 9 | „OCR přečetlo špatně datum. Co teď?“ | Nápověda/formulář: otevřít výdaj, porovnat s přílohou a opravit údaje. Nevydávat neznámé pole za ověřené. |
| 10 | „Můžu účtenky posílat e-mailem?“ | Nápověda: osobní adresa ve Výdajích; příchozí výdaje ke kontrole. Příjem závisí na dostupné e-mailové službě. |
| 11 | „Chci obnovit adresu pro příjem účtenek.“ | Formulář `/expenses`; obnova zneplatní starou adresu. Není to chatová změna. |
| 12 | „Znamená uplatnění DPH u výdaje automaticky nárok na odpočet?“ | Nápověda: příznak v evidenci není právní ověření odpočtu ani přiznání k DPH. |
| 13 | „Kolik mám výdajů tento měsíc?“ | Čtení: `expense_summary`, aktuální měsíc, součty odděleně podle měn a uvedený počet načtených záznamů. |
| 14 | „Ukaž souhrn výdajů za minulý měsíc.“ | Čtení: předchozí celý měsíc, bez budoucích dat. Pokud limit omezí výsledek, označit částky jako neúplné. |

Přílohy mohou být JPEG, PNG, WebP, HEIC, HEIF nebo PDF do 8 MB. Přímé AI čtení ve formuláři podporuje JPEG, PNG a WebP. Tyto seznamy se nesmějí zaměňovat. Neexistuje chatový příkaz, který by sám připojil soubor účtenky k novému výdaji.

## Daně, paušál a odvody

Daně jsou orientační model ve Startu a Pro. Nové chatové podklady `tax_inputs` jsou čtení zaznamenaných údajů, nikoli nový daňový výpočet nebo daňové přiznání.

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 15 | „Jak funguje odhad daní?“ | Nápověda: `/dane`, země účtu, vstupy, omezení; nepřidávat nové zákonné sazby nebo limity. |
| 16 | „Jak porovnám skutečné výdaje a paušál?“ | Nápověda: český model porovnává skutečné výdaje, výdajový paušál a dostupnou paušální daň. |
| 17 | „Je výdajový paušál totéž jako paušální daň?“ | Nápověda: rozlišit způsob výdajů a samostatný daňový režim; nejlevnější varianta neověřuje všechny podmínky. |
| 18 | „Kde najdu odhad sociálního a zdravotního pojištění?“ | Nápověda: příslušné řádky české kalkulačky v `/dane`; jiné země jen podle dostupného modelu. |
| 19 | „Odkud kalkulačka bere příjmy?“ | Nápověda: zaplacené faktury a opravné doklady podle data vystavení; nezaplacené částky zvlášť. Nejde o skutečné datum přijetí peněz. |
| 20 | „Můžu pro daňový odhad zadat jiné roční příjmy?“ | Formulář `/dane`: ruční úprava vstupů pro scénář, ne změna faktur ani automatické uložení daní. |
| 21 | „Proč se roční odhad liší od dosavadní skutečnosti?“ | Nápověda: projekce přepočítává dosavadní část roku; nezná budoucí zakázky ani sezónnost. |
| 22 | „Proč nejsou cizoměnové faktury v kalkulačce?“ | Nápověda: daňová stránka zahrnuje domácí měnu a upozorňuje na vynechané cizí měny. |
| 23 | „Připrav mi podklady k daním.“ | Čtení: `tax_inputs`, výchozí aktuální rok; zvlášť zaplacené/nezaplacené mezisoučty faktur a uložené výdaje po měnách. Odkaz `/dane`. |
| 24 | „Připrav mi podklady k daním za minulý měsíc.“ | Čtení: podporované období, datum vystavení faktur a datum výdaje; nedopočítávat daň, zisk, nárok na odpočet ani plátcovství. |
| 25 | „Podej za mě daňové přiznání.“ | Vysvětlit hranici: podání není implementováno. Nabídnout podklady, kalkulačku a účetní export; nic neoznačit za podané. |
| 26 | „Kde připočítám DPH k ceně?“ | Nápověda: veřejná `/kalkulacka-dph`; nezaměňovat s daní z příjmů, odvody nebo podáním přiznání k DPH. |

Podklady `tax_inputs` zahrnují faktury a opravné doklady; vynechávají koncepty, storna, nabídky, zálohové faktury a DDPP. Fakturované částky jsou mezisoučty, výdaje jsou uložené částky, nikoli ověřené daňové náklady. Měny se nepřevádějí. Limit je nejvýše 1000 načtených záznamů z každého zdroje; při zkrácení se nesmí tvrdit, že jde o kompletní částky.

## Finance, cashflow a faktury k zaplacení

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 27 | „Kde najdu finance a cashflow?“ | Nápověda: `/dashboard`; `/finance` je stará přesměrovaná cesta. Základ zdarma, rozšířené grafy a výdaje od Startu. |
| 28 | „Co ukazuje přehled příjmů a výdajů?“ | Nápověda: evidované doklady a jejich stavy, nikoli živý bankovní zůstatek ani kompletní účetnictví. |
| 29 | „Ukaž fakturační souhrn za tento měsíc.“ | Čtení: `summary`, vlastní účet; vystavené, zaplacené a nezaplacené částky odděleně po měnách. |
| 30 | „Ukaž fakturační souhrn za minulý měsíc.“ | Čtení: přesné podporované období. Nezaměnit s výdajovým souhrnem nebo daňovými podklady. |
| 31 | „Proč se součet v chatu liší od Přehledu?“ | Nápověda: porovnat období, typy dokladů a měny; Přehled může převádět do domácí měny, chat je odděluje. |
| 32 | „Ukaž nezaplacené faktury.“ | Čtení: vlastní nezaplacené faktury; žádné automatické odeslání e-mailů ani přepnutí stavu. |
| 33 | „Ukaž faktury po splatnosti.“ | Čtení: vlastní nezaplacené doklady s prošlou splatností. Neznamená ověření příchozích bankovních plateb. |

## Klienti a ARES

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 34 | „Jak doplním klienta z ARESu?“ | Nápověda: veřejný český registr podle IČO, kontrola údajů, odkaz `/clients`. |
| 35 | „Najdi českou firmu podle tohoto IČO: [skutečné IČO].“ | Veřejné dohledání; nehledat smyšlené číslo, neslibovat automatické uložení klienta. |
| 36 | „Ukaž mi klienty.“ | Čtení: vlastní seznam, nejvýše 25 na stránku, stabilní řazení a informace o pokračování. |
| 37 | „Další klienti.“ | Čtení: další stránka seznamu, nenahrazovat obecným FAQ a nevydávat první stránku za celou databázi. |
| 38 | „Přidej klienta Studio Javor, [adresa], [e-mail].“ | Potvrzení: `create_client`, ověřit úplnost a limit tarifu. |
| 39 | „Změň e-mail uloženého klienta Studio Javor na [nový e-mail].“ | Čtení a potvrzení: `update_client`; více shod nejdřív rozlišit. Nevymýšlet adresu. |
| 40 | „Smaž vybraného klienta Studio Javor.“ | Potvrzení: `delete_client`; výslovný konkrétní záznam, ne slib přepsání starých vystavených dokladů. |
| 41 | „Kolik klientů je zdarma?“ | Nápověda: Free až 5 klientů, neomezené faktury v tomto rozsahu; Start/Pro neomezení klienti. |

## Bankovní import

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 42 | „Je Fakturo přímo propojené s bankou?“ | Nápověda: ruční import výpisu a potvrzení shod v `/settings#parovani`, bez přímé synchronizace. |
| 43 | „Jaký bankovní soubor mám stáhnout?“ | Nápověda: CSV/TXT/ABO/GPC; neslibovat bankovní XML, PDF ani automatické přihlášení do banky. |
| 44 | „Nahraj tento výpis a spáruj platby.“ | Formulář `/settings#parovani`; uživatel nahraje soubor, zkontroluje a potvrdí shody. Chat soubor neimportuje. |
| 45 | „Platba se nespárovala, co mám ověřit?“ | Nápověda: číslo/variabilní symbol, částku a měnu konkrétní faktury; nepřiřadit k jiné náhodné faktuře. |
| 46 | „Zaplať fakturu bankovním převodem.“ | Hranice: bankovní převody nejsou implementované. Odlišit od evidence již přijaté platby. |

## Pravidelné faktury a upomínky

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 47 | „Jak vytvořím pravidelnou fakturu?“ | Nápověda/formulář `/recurring`, Pro; nové opakování nelze založit chatovým taskem. |
| 48 | „Ukaž moje pravidelné fakturace.“ | Čtení: existující vlastní záznamy, Pro. |
| 49 | „Pozastav vybranou pravidelnou fakturaci.“ | Potvrzení: `pause_recurring`, Pro; žádné mazání vystavených dokladů. |
| 50 | „Obnov vybrané opakování.“ | Potvrzení: `resume_recurring`, Pro. |
| 51 | „Smaž vybrané opakování.“ | Potvrzení: `delete_recurring`, Pro; nová fakturace se tím nezakládá. |
| 52 | „Jak zapnu automatické upomínky?“ | Nápověda `/settings#upominky`, Pro, termíny a tón. |
| 53 | „Nastav věcné upomínky sedm dní po splatnosti.“ | Potvrzení: `set_reminders`, Pro; nehlásit okamžité odeslání konkrétního e-mailu. |
| 54 | „Vypni automatické upomínky.“ | Potvrzení: `set_reminders` s prázdnými termíny, Pro. |
| 55 | „Pošli klientovi upomínku hned.“ | Hranice: samostatný okamžitý reminder task není implementovaný. Nezaměnit bez vysvětlení s odesláním faktury. |

## Faktury, koncepty, opravy a nabídky

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 56 | „Vytvoř mi fakturu.“ | Zahájit sběr údajů, ne vrátit obecnou odpověď. Ptát se na jeden chybějící údaj a zachovat již známé hodnoty. |
| 57 | „Připrav fakturu pro uloženého klienta: dvě hodiny konzultace po 1000 CZK; jsem neplátce.“ | Návrh; ověřit klienta, dodavatele a DPH. Nabídnout uložení konceptu `create_invoice_draft` až s úplnými povinnými údaji. |
| 58 | „Uprav položku u vybraného konceptu na tři hodiny.“ | Čtení detailu a potvrzení `update_invoice`; pouze koncept, sazby a ceny nehádávat. |
| 59 | „Vystav tento koncept.“ | Formulář existujícího konceptu; chat sám vystavení neprovádí. Po uložení neodkazovat na další nový doklad. |
| 60 | „Označ vybranou vystavenou fakturu jako zaplacenou.“ | Potvrzení `mark_invoice_paid`; evidence platby, nikoli převod peněz. |
| 61 | „Vrať vybranou fakturu do nezaplacených.“ | Potvrzení `mark_invoice_unpaid`; platný vystavený doklad, ne koncept ani storno. |
| 62 | „Zkopíruj vybranou fakturu do nového konceptu.“ | Potvrzení `copy_invoice`; původní doklad zůstává. |
| 63 | „Smaž tento koncept faktury.“ | Potvrzení `delete_invoice`; pouze vlastní koncept nebo nabídka. Vystavenou fakturu task nesmaže. |
| 64 | „Pošli vybranou vystavenou fakturu na e-mail uložený na dokladu.“ | Potvrzení `send_invoice`; konkrétní vystavený, nestornovaný doklad a ověřený příjemce. |
| 65 | „Jak opravím už vystavenou fakturu?“ | Nápověda/formulář původního dokladu pro opravný doklad, storno nebo DDPP; chat tyto operace neprovádí. |
| 66 | „Můžu začít bez registrace?“ | Veřejná nápověda a `/generator`, nikdy přihlašováním chráněné `/invoices/new`. PDF do rukou uživatele; QR jen s vyplněným IBAN. |
| 67 | „Jak vytvořím cenovou nabídku?“ | Nápověda/formulář `/invoices/new`, Start/Pro, typ nabídka. Chat netvrdí, že novou nabídku uložil. |
| 68 | „Převeď nabídku na fakturu.“ | Formulář původní nabídky; výsledkem je koncept ke kontrole a vystavení, ne přímý chatový quote task. |

## Účetní exporty, import, profily a tarify

| # | Otázka nebo úkol | Postup a ověřitelný výsledek |
| --- | --- | --- |
| 69 | „Jak exportuji faktury do Pohody nebo ISDOC?“ | Nápověda/formulář `/settings#export`, Start/Pro. Pro českou zemi Pohoda/ISDOC/UBL; jinde UBL/Xero/QuickBooks. |
| 70 | „Můžu stáhnout klienty do CSV zdarma?“ | Nápověda: CSV klientů a faktur ve všech plánech; CSV výdajů od Startu. |
| 71 | „Vytvoř a pošli odkaz mojí účetní.“ | Formulář pro vytvoření/obnovu/zrušení odkazu v Nastavení, Start/Pro; chat sám odkaz negeneruje ani neodesílá třetí osobě. |
| 72 | „Jak převedu faktury z jiné aplikace?“ | Nápověda/formulář `/import`; ISDOC/ISDOCX, XML s ISDOC, CSV, ZIP s podporovanými soubory, náhled a potvrzení. |
| 73 | „Mám jen Excel XLSX. Co s ním?“ | Nápověda: nejdřív export CSV, poté mapování sloupců; žádný příslib přímého XLSX importu. |
| 74 | „Kde změním údaje a bankovní účet dodavatele?“ | Formulář `/settings#dodavatel`; Faktík údaje dodavatele ani bankovní účet sám nevybírá a nemění. |
| 75 | „Jak přidám další profil, logo nebo barvu?“ | Nápověda: více profilů a logo Pro, barva od Startu, formulář dodavatele. |
| 76 | „Ulož šablonu položky Konzultace, jednotka hodina, cena 1000 CZK.“ | Potvrzení `create_template`, Pro; neplést se založením pravidelné faktury. |
| 77 | „Smaž vybranou šablonu položky.“ | Potvrzení `delete_template`, Pro. Úprava existující šablony patří do formuláře. |
| 78 | „Který tarif potřebuji na výdaje, daně a účetní exporty?“ | Nápověda: Start/Pro; konkrétní ceny ze společného `PRICES`, ne samostatný ručně udržovaný ceník. |
| 79 | „Změň mi tarif na Pro.“ | Formulář `/settings#predplatne`; Faktík neprovádí změnu předplatného v chatu. |

## Přesně implementované změny

V `TASK_OPERATIONS` je 19 operací. Všechny vyžadují přihlášení, vlastní záznamy, povolený tarif a skutečné potvrzení karty. Omezení kontroluje backend i při provedení; jazykový model je neobchází.

| Operace | Rozsah |
| --- | --- |
| `create_client`, `update_client`, `delete_client` | Vlastní klienti, tarifní limit zůstává. |
| `create_expense`, `update_expense`, `delete_expense` | Textové údaje výdaje, Start/Pro; žádné připojení souboru v tasku. |
| `create_invoice_draft`, `update_invoice` | Nový koncept či úprava vlastního konceptu; výslovné údaje o DPH, ověřený dodavatel, žádné vystavení. |
| `mark_invoice_paid`, `mark_invoice_unpaid` | Evidence platby existující vystavené faktury, žádný převod peněz. |
| `copy_invoice`, `delete_invoice` | Nový koncept z kopie; smazání jen konceptu/nabídky. |
| `send_invoice` | Vystavená, nestornovaná faktura a skutečný uložený či výslovně zadaný příjemce. |
| `pause_recurring`, `resume_recurring`, `delete_recurring` | Jen existující opakování, Pro; nová série se zakládá ve formuláři. |
| `create_template`, `delete_template` | Šablony položek, Pro; úprava existující šablony přes formulář. |
| `set_reminders` | Termíny a tón upomínek, Pro; prázdné termíny je vypnou. Není to okamžité odeslání konkrétní upomínky. |

## Kritéria kontroly odpovědí

- Obecná otázka vrátí správnou jazykovou odpověď a existující odkaz; jazykové verze nemají český záložní text.
- „Jak funguje odhad daní?“ a „Jak přečtu účtenku z fotky?“ mají přesné aliasy ve všech deseti jazycích, shodné s návrhy v chatu.
- Krátká česká témata jako „výdaje“, „daně“, „finance“, „paušál“, „účtenky“ nebo „šablony položek“ jsou nápověda. „Moje výdaje tento měsíc“ je čtení účtu.
- Při neznámé částce, měně, datu, DPH, klientovi nebo příjemci se doplní údaj; nepoužije se smyšlená hodnota. Při více shodách se nejdřív upřesní záznam.
- Faktík nehlásí uložení či odeslání před skutečným úspěchem. Chyba načtení se nezmění na nulové výdaje; neúplný souhrn se neoznačí za kompletní.
- Před potvrzením změny nejsou zápisy. Čtení souhrnu výdajů nebo daňových podkladů nemá potvrzovací kartu, protože nic nemění.
- Částky různých měn se v chatových souhrnech nesčítají. Daňové podklady nejsou zisk, daň, přiznání ani přehled příjmů podle data přijetí platby.
- Plánová oprávnění jsou stejná v chatu i ve formulářích. Přechod na vyšší tarif, změny dodavatele, bankovní soubory a právní opravy nejsou skryté chatové operace.

## Zdroje v aplikaci

- [Společný ceník a funkce](../src/lib/pricing.ts), [kontroly tarifu](../src/lib/plan.ts).
- [Seznam operací a odkazy](../src/lib/assistant/tasks.ts), [validace návrhů](../src/lib/assistant/task-validation.ts), [serverová příprava](../src/lib/assistant/task-server.ts), [provedení operací](../src/lib/assistant/task-dispatch.ts).
- [Čtení účtu](../src/lib/assistant/account-tools.ts), [výdajové a daňové souhrny](../src/lib/assistant/account-summary.ts), [přímé finanční požadavky](../src/lib/assistant/financial-help.ts).
- [Výdaje a přílohy](../src/components/ExpensesPageClient.tsx), [upload přílohy](../src/app/api/expenses/receipt/route.ts), [čtení obrázku](../src/app/api/expenses/recognize/route.ts), [příjem e-mailu](../src/app/api/inbound/expense/route.ts).
- [Česká daňová kalkulačka](../src/components/TaxEstimateClient.tsx), [výběr země a vstupů](../src/app/[locale]/(dashboard)/dane/page.tsx), [finanční přehled](../src/app/[locale]/(dashboard)/dashboard/page.tsx).
- [Bankovní formulář](../src/components/BankStatementUpload.tsx), [bankovní parser](../src/lib/bankParser.ts), [bankovní načtení](../src/app/api/bank/upload/route.ts).
- [Formáty importu](../src/lib/import/files.ts), [importní stránka](../src/components/import/ImportPageClient.tsx), [formáty exportu podle země](../src/lib/exportFormats.ts), [CSV](../src/app/api/export/csv/route.ts), [účetní export](../src/app/api/export/accounting/route.ts).
- [Dodavatelé a vzhled](../src/components/SenderProfilesManager.tsx), [šablony](../src/components/ItemTemplatesManager.tsx), [upomínky](../src/components/ReminderSettings.tsx), [uživatelské scénáře návrhů](../src/lib/assistant/suggestions.ts), [podrobný popis akcí Faktíka](faktik-actions.md).
