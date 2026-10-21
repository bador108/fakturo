# Opravy auditu Fakturo — 21. října 2026

Změny jsou určené k revizi ve větvi `fix/security-reliability-2026-10-21`.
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
- Součástí větve jsou také dříve připravené zdroje FAKTURO Desktop, přihlášení a stahování z dashboardu; [Windows dokumentace](windows-app.md) popisuje jejich sestavení a podpis.

## Nasazení

Před nasazením webového kódu aplikovat v cílovém Supabase projektu postupně:

1. `supabase/migration17_atomic_invoices.sql`
2. `supabase/migration18_payments_delivery.sql`
3. `supabase/migration19_invoice_corrections.sql`
4. `supabase/migration20_atomic_import.sql`
5. `supabase/migration21_invoice_email_delivery.sql`

Migrace předpokládají stávající schéma a předchozí migrace 1–16. Jsou aditivní, zachovávají historické faktury, Stripe identifikátory a záznamy upomínek. Každá proběhne v transakci. Chybějící RPC způsobí odmítnutí operace, proto se samotný webový kód nesmí nasadit napřed. Migrace se v této změně **neaplikovaly na produkci**. Před jejich provedením použít aktuální zálohu a ověřit cílový projekt.

Po migracích ověřit běžné vytvoření/úpravu konceptu, PDF s vlastním logem/QR, zamknutí vystaveného dokladu, storno, checkout a Stripe testovací webhook. Následně lze větev sloučit a nasadit. Zpětný návrat řešit vrácením aplikace; aditivní sloupce/tabulky a doručovací záznamy ponechat. Neodstraňovat historii idempotency při vracení kódu.

## Ověření a hranice

Regresní testy spouštějí skutečné TypeScript handlery s izolovanými session/Stripe/Resend fixturemi. `database-integrity.test.mjs` provádí nové SQL migrace ve skutečném PostgreSQL přes PGlite: ověřuje návrat celé transakce, oprávnění rolí/RLS, opakované zpracování a stav zámků. Jedna PGlite instance serializuje spojení; samostatné souběžné serverové transakce je nutné ověřit také na staging PostgreSQL. PDF test používá místní Chrome, kontroluje font, QR a blokování skriptu/lokálního požadavku; bez dostupného Chrome je tento jediný test vynechán.

Sestavení CI používá pouze neaktivní placeholder konfiguraci ze `scripts/build-ci.mjs`. Testy neprovedly ostrou platbu, neodeslaly e-mail a neupravily produkční účty. Přihlášení reálným Google/heslovým účtem, podpis Windows a skutečné externí doručení vyžadují následné provozní ověření.

Hromadný import nově ukládá celou dávku v jedné transakci (migrace 20), neplatný nebo příliš dlouhý doklad odmítá celý. Migrace 21 ukládá i první odeslání opakované faktury do trvalé fronty. Po nasazení workeru je potřeba aktivovat `supabase/schedules/email-delivery.sql`: Supabase scheduler zpracovává obě e-mailové fronty každých deset minut i na Vercel Hobby. Jednorázový krátkodobý token vzniká uvnitř DB; v cron SQL není trvalý přihlašovací klíč. Po 23 hodinách se nejasné doručení bezpečně zastaví a vyžaduje kontrolu u Resend.

Přibyly také obnovitelné chybové obrazovky, chráněný health check a omezené strukturované logování; viz [provozní diagnostika](runtime-reliability.md). Hodinový GitHub monitor kontroluje web a závislosti. [Zálohy](backups.md) zahrnují šifrovaný Storage archiv a oddělený restore drill. Dostupnost souborů nebo zdrojů automatizací sama neprokazuje aktivní produkční nastavení; závěrečné ověření uvádí skutečně provedené kroky.

Nepodepsaný Windows instalátor stále vyžaduje skutečnou podpisovou identitu pro veřejnou podepsanou distribuci. Tato změna nepředstírá odstranění SmartScreen reputačního upozornění.
