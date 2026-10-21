# Opravy auditu Fakturo — 21. října 2026

Změny vznikly ve větvi `fix/security-reliability-2026-10-21`; souhrnná revize je [PR #2](https://github.com/bador108/fakturo/pull/2).
Výchozí zjištění zachycuje [audit](audit-2026-10-21.md); jeho původní skóre není novým hodnocením opravené verze.

## Implementované opravy

- Klienti, dodavatelské profily a opakované faktury přijímají jen výslovně povolená pole. Změna vlastníka/ID/časových údajů vstupem je odmítnuta. Migrace 17 doplňuje RLS klientů.
- PDF i e-mail escapují uvozovky. Loga mohou pocházet jen z nastaveného Supabase bucketu aplikace; neplatná historická loga se nevykreslí. PDF prohlížeč má vypnutý JavaScript, povolené vložené fonty/QR a blokuje ostatní síťové zdroje i přesměrování.
- Vytvoření, úprava a odvození faktury ukládají hlavičku i položky v jedné transakci. Úprava a smazání uvnitř transakce znovu ověřují vlastníka a stav dokladu. Selhání položek ani omezení cizího klíče nesmaže původní data.
- Storno a vznik opravného dokladu jsou jedna transakce. Souběžné druhé storno skončí konfliktem bez dalšího opravného dokladu.
- Opakovaná fakturace zamyká šablonu, ověřuje původní datum/verzi a posouvá termín společně s uložením faktury. Kolize čísla se opakuje. Krátký měsíc neztratí původní den. Po dlouhé pauze vznikne jedna současná faktura a plán pokračuje prvním budoucím termínem; nevytváří postupně denní dávku starých období.
- Veřejný rate limit spotřebuje kvótu jedním atomickým DB voláním. Při chybě nedovolí další práci.
- Checkout chrání databázový zámek a Stripe idempotency; aktivní předplatné vede do portálu. Webhook ověřuje podpis, čte současný stav Stripe a potvrzuje událost až po atomickém uložení tarifu a záznamu o zpracování.
- Upomínky používají uložený neměnný obsah, zámek doručení a Resend idempotency. Podrobnosti a provozní omezení jsou v [payments-delivery.md](payments-delivery.md).
- Bankovní párování ukazuje skutečný počet změn. Selhání smazání/pozastavení/importu zachová použitelný formulář a zobrazí chybu. Přihlášení zachová ověřený checkout cíl. Země podnikání a jazyk rozhraní se ukládají nezávisle; změna jazyka zachová query/hash.
- Next.js 15.5.28 a React 19.0.9 nahrazují původní Next 14/React 18. Route parametry, searchParams a cookies používají asynchronní rozhraní. Clerk a další opravitelné závislosti jsou aktualizované, aby neobsahovaly nalezené kritické advisories. Přibyla CI kontrola typů, lintu, testů a sestavení.
- Dříve připravené zdroje FAKTURO Desktop zůstávají v historii změny. Další vývoj a vydání Windows aplikace jsou na přání vlastníka pozastavené.

## Nasazení

Před nasazením webového kódu aplikovat v cílovém Supabase projektu postupně:

1. `supabase/migration17_atomic_invoices.sql`
2. `supabase/migration18_payments_delivery.sql`
3. `supabase/migration19_invoice_corrections.sql`
4. `supabase/migration20_atomic_import.sql`
5. `supabase/migration21_invoice_email_delivery.sql`

Migrace předpokládají stávající schéma a předchozí migrace 1–16. Jsou aditivní, zachovávají historické faktury, Stripe identifikátory a záznamy upomínek. Každá proběhne v transakci. Chybějící RPC způsobí odmítnutí operace, proto se samotný webový kód nesmí nasadit napřed.

Migrace 17–21 byly 21. října 2026 úspěšně aplikované na produkční Supabase projekt `xiiaunjuhcdtzygauooc`. Předcházela jim čerstvá šifrovaná záloha a úspěšná obnova do izolovaného PostgreSQL 17. Následná kontrola potvrdila instalaci všech 12 sledovaných funkcí a zákaz přímého spuštění pro `anon` a `authenticated`.

Produkční web `fakturo.online` byl následně přepnut na opravenou verzi. Chráněný health check vrátil HTTP 200 pro všech šest kontrol včetně nulového počtu zaseknutých úloh v obou frontách. Zpětný návrat řešit vrácením aplikace; aditivní sloupce/tabulky a doručovací záznamy ponechat. Neodstraňovat historii idempotency při vracení kódu.

## Ověření a hranice

Regresní testy spouštějí skutečné TypeScript handlery s izolovanými session/Stripe/Resend fixturemi. `database-integrity.test.mjs` provádí nové SQL migrace ve skutečném PostgreSQL přes PGlite: ověřuje návrat celé transakce, oprávnění rolí/RLS, opakované zpracování a stav zámků. Jedna PGlite instance serializuje spojení; samostatné souběžné serverové transakce je nutné ověřit také na staging PostgreSQL. PDF test používá místní Chrome, kontroluje font, QR a blokování skriptu/lokálního požadavku; bez dostupného Chrome je tento jediný test vynechán.

Sestavení CI používá pouze neaktivní placeholder konfiguraci ze `scripts/build-ci.mjs`. Automatizované regresní testy neprovádějí ostré platby ani neodesílají e-maily. Přihlášení reálným Google/heslovým účtem a skutečné externí doručení vyžadují samostatné provozní ověření.

Hromadný import nově ukládá celou dávku v jedné transakci (migrace 20), neplatný nebo příliš dlouhý doklad odmítá celý. Migrace 21 ukládá i první odeslání opakované faktury do trvalé fronty. Po nasazení workeru byl aktivován `supabase/schedules/email-delivery.sql`: Supabase scheduler zpracovává obě e-mailové fronty každých deset minut i na Vercel Hobby. Jednorázový krátkodobý token vzniká uvnitř DB; v cron SQL není trvalý přihlašovací klíč. Po 23 hodinách se nejasné doručení bezpečně zastaví a vyžaduje kontrolu u Resend.

Přibyly také obnovitelné chybové obrazovky, chráněný health check a omezené strukturované logování; viz [provozní diagnostika](runtime-reliability.md). Hodinový GitHub monitor kontroluje web a závislosti. [Zálohy](backups.md) zahrnují šifrovaný Storage archiv a oddělený restore drill. Dostupnost souborů nebo zdrojů automatizací sama neprokazuje aktivní produkční nastavení; závěrečné ověření uvádí skutečně provedené kroky.

Nepodepsaný Windows instalátor stále vyžaduje skutečnou podpisovou identitu pro veřejnou podepsanou distribuci. Tato změna nepředstírá odstranění SmartScreen reputačního upozornění.

### Provedené ověření

- Regresní sada: 118/118, bez vynechaných testů. Stávající produktová sada: 34/34, asistent: 125/125.
- Lint, TypeScript, produkční sestavení a GitHub CI prošly. Produkční dependency audit nehlásí žádnou zranitelnost; to není tvrzení o vývojových nástrojích.
- Produkční PDF routy mají ve skutečných build traces všechny čtyři komprimované soubory Chromium a oba potřebné fonty.
- [Úplná záloha a obnova](https://github.com/bador108/fakturo/actions/runs/39642430987) prošla včetně porovnání počtů řádků všech tabulek se stejným dumpem a kontroly velikostí/checksumů všech zálohovaných souborů.
- Nativní `pg_net` ověření dosáhlo produkčního workeru s jednorázovým tokenem: HTTP 200, token spotřebovaný právě jednou, obě prázdné fronty zpracované bez odeslání zprávy. Aktivní cron má očekávaný desetiminutový interval a oprávnění spustit dispatcher.
- Skutečný browserový test odhalil ztrátu fragmentu při návratu do výchozí češtiny přes RSC přesměrování. Změna jazyka nyní otevírá přímo kanonickou adresu vytvořenou pomocí `getPathname`; nové regresní případy zachovávají query i fragment v obou směrech.
- Po migracích a zapnutí scheduleru prošla také [čerstvá úplná záloha a obnova](https://github.com/bador108/fakturo/actions/runs/39679074458). Odesílací doména `fakturo.online` má v Resend stav `verified`; tato kontrola neposílá zprávu a nedokládá její doručení do schránky.
- Sdílený číselný editor zachovává rozepsaný text místo převodu přechodného neplatného vstupu na nulu. Skutečný React 19 a Chrome ověřují fyzické klávesy v češtině i angličtině pro ceny `123.45`, `456.78`, `0.50`, množství `1.25`, českou čárku, mazání a externí změny hodnoty. Nativní číselný typ, validace, události a přístupnost zůstávají zachované.
- Průběžné ukládání faktur a výdajů aktualizuje oznámení pouze při změně jeho stavu. Browserové testy skutečných produkčních callbacků ověřují dlouhé psaní bez nadbytečných renderů, obnovu rozepsaných údajů i chybu lokálního úložiště. Samotná lokální fixture nereprodukovala dříve zachycenou chybu React 185; její nepřítomnost se posuzuje také při plném průchodu produkčním dashboardem.
- Jazykový middleware zachovává zakódované názvy klientů s doslovným `%`, včetně kanonického přesměrování z `/cs`. Stránka detailu jednou bezpečně dekóduje segment podle ověřeného chování nainstalovaného Next.js; doslovné `%` nezpůsobí výjimku. Názvy končící jako soubor (např. `firma.example`) také vždy procházejí přihlášením a lokalizací. Lokální Next server ověřil 18 kombinací skutečných cest; testy zahrnují i nezměněné cizí cíle a statické soubory.
