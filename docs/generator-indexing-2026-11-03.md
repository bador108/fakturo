# Veřejný nadpis generátoru při nedostupném ověření účtu

Generátor skrýval celý fieldset do ověření session, včetně veřejného H1 a popisu.
Při nedostupném `/api/assistant/session` zůstaly skryté. Nadpis a popis jsou nyní
mimo tuto hranici. Horní tlačítko PDF má vlastní kontrolu `session.status`, protože
už nedědí zákaz ovládání z fieldsetu. Uložené údaje a ostatní ovládací prvky dál
zůstávají skryté a vypnuté, dokud není ověřen příslušný účet nebo anonymní relace.

## Podklady ze Search Console

- Uživatel 3. 11. dodal kontrolu `https://fakturo.online/generator`:
  **Procházeno – momentálně neindexováno**, poslední procházení
  **29. 10. 2026 14:07:28**, Googlebot pro chytré telefony.
- Načtení úspěšné, procházení i indexování povolené; uvedená i vybraná canonical
  odpovídají generátoru.
- Kontrola URL uvádí u sitemapy „Dočasná chyba zpracování“, ale uživatel zvlášť
  ověřil hlavní přehled Soubory Sitemap: stav **Úspěšně**.
- Nemáme doloženo, zda byl generátor dříve indexován nebo kolik zobrazení před
  propadem přinášel. Výsledek sám nepotvrzuje příčinu celkového propadu webu.

## Ověření opravy

- Chromium na místním Next.js serveru, mobilní rozměr 390 × 844: při zablokovaném
  session API byl H1 před změnou skrytý, po změně viditelný. Právě jeden H1,
  správná canonical, HTTP 200, žádná nezachycená JS chyba ani horizontální přetékání.
- Při simulované platné anonymní session lze formulář upravovat a po vyplnění
  jmen se tlačítko PDF zpřístupní. Následné selhání ověření po návratu do okna
  skryje a vypne formulář i stažení; veřejný nadpis zůstane viditelný.
- HTML české i anglické verze obsahuje H1 mimo chráněný fieldset. Bez JavaScriptu
  zůstává obsah v tomto vývojovém serveru skrytý v interním streamovaném segmentu
  Next.js. Tento test proto nepotvrzuje plné zobrazení stránky bez JavaScriptu.
- Prošlo 14 existujících testů `generator-session` a `generator-handoff`, cílený
  ESLint a TypeScript. Browser používá náhradní font, protože síťová brána blokuje
  Google Fonts. PDF se nevytvářelo, zákaznická data se nepoužila.

Lokální důkazy: `/workspace/shared/audits/generator-indexing-2026-11-03/`.
Test se zablokovaným API je reprodukce podmínky, nikoli důkaz, že ji Google při
posledním procházení skutečně zažil. Změna řeší konkrétní dostupnost veřejného
obsahu; neslibuje indexaci ani obnovení pozic. Produkční nasazení a výsledné
vykreslení Googlem je nutné ověřit živým testem generátoru po nasazení.
