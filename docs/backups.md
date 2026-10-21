# Zálohy a ověření obnovy

`.github/workflows/db-backup.yml` denně vytváří dvě oddělené AES-256 šifrované zálohy s 30denní retencí: SQL dump schématu `public` a archiv obsahu všech Supabase Storage bucketů. Před archivací ověřuje každý stažený objekt pomocí SHA-256. V artefaktech se nikdy nepublikuje otevřený dump ani soubory.

GitHub Actions secrets: `SUPABASE_DB_URL`, `BACKUP_PASSPHRASE`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Dvě původní hodnoty zachováváme; přístupy ke Storage se nastavují stejnému repozitáři jako stávající DB záloha. Lokální konfigurace ani produkční klíče nepatří do Git.

`restore-drill.yml` navazuje na úspěšnou zálohu. Dešifruje její SQL do jednorázového PostgreSQL 17 na GitHub runneru, ověří kompletní `pg_restore --exit-on-error` a základní tabulky. Storage archiv rozbalí pouze na runneru a ověří velikost a checksum každého objektu. Obnovená zákaznická data se nenahrávají jako artefakt ani nevypisují do logu. Chyba obnovy způsobí neúspěšný workflow; vlastník repozitáře může dostávat běžná upozornění GitHub Actions.

Pro skutečnou obnovu souborů do cílového Supabase projektu dešifrovat archiv, nastavit pouze v prostředí `RESTORE_SUPABASE_URL`, `RESTORE_SUPABASE_SERVICE_ROLE_KEY`, `RESTORE_CONFIRM_PROJECT` (ID cílového projektu) a spustit:

```sh
node scripts/storage-backup.mjs verify /bezpecna/cesta/k/archivu
node scripts/storage-backup.mjs restore /bezpecna/cesta/k/archivu
```

Obnova před první změnou ověří všechny checksumy. Vytvoří chybějící buckety s původní veřejností, MIME omezeními a limitem velikosti; uloží soubory na původní cesty. Existující soubory nepřepisuje. Politiky řízení přístupu spravované platformou je potřeba u náhradního projektu znovu aplikovat podle jeho nastavení. Tento archiv nezahrnuje Clerk účty, Stripe smlouvy ani konfiguraci třetích stran. SQL a Storage se čtou postupně; nejde o společný bodový snapshot při souběžných změnách.

Lokální testy ověřují skutečné čtení/zápis archivu a obnovu bytů do izolované náhrady Storage API. Skutečný restore drill na GitHubu a přenos do náhradního Supabase jsou samostatné kontroly; jejich úspěch se musí doložit běhy workflow, nikoliv samotnou existencí těchto souborů.
