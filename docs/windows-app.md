# FAKTURO Desktop 1.1

Samostatná aplikace Electron pro Windows 10/11 x64. Potřebuje internet.
Instalátor má vlastní české okno WPF v barvách Faktura. NSIS na pozadí zajišťuje
instalaci pro aktuálního uživatele, zástupce, odinstalátor a aktualizaci existující
instalace. Úvodní anglický dialog NSIS není hlavním instalačním rozhraním.

## Spuštění a přihlášení

- Aplikace nejdřív otevře vlastní lokální okno `fakturo-ui://app/`, nezávisle na
  dostupnosti internetu. Horní lišta má logo, zpět, obnovení a nativní ovládání okna.
- V odděleném sandboxovaném `WebContentsView` otevře **existující `/dashboard`**.
  Nepotřebuje `/desktop/start`. Nepřihlášeného web přesměruje na své běžné
  přihlášení, které zůstane uvnitř aplikace.
- E-mail a heslo používají stejný Clerk formulář jako web. Profil a cookies jsou
  v `persist:fakturo`; po restartu platná relace zůstává.
- Google přihlášení v nasazených formulářích zavolá úzkou metodu desktop bridge.
  Aplikace ověří `/api/desktop/status`, otevře systémový prohlížeč s jednorázovým
  stavem a veřejným ECDH klíčem. `/desktop/connect` vyžaduje účet a výslovné
  potvrzení zobrazeného e-mailu. Uživatel se může přihlásit přes Google i běžně.
- Same-origin POST `/api/desktop/connect` vytvoří pro **ověřeného aktuálního
  uživatele** jednorázový Clerk ticket na 90 sekund. ECDH P-256, HKDF-SHA256 a
  AES-256-GCM jej zašifrují pro běžící instanci. Protokol `fakturo://auth` vrátí
  šifrovaný callback. Jen hlavní frame `/desktop/callback` může jednou převzít
  ticket. Clerk aktivuje relaci a otevře dashboard. Stav vyprší za pět minut.
- Pokud server desktop bridge neinzeruje, aplikace nenaviguje na neexistující
  adresy. Ukáže, že Google propojení vyžaduje webovou aktualizaci, a nabídne
  přihlášení heslem nebo otevření webu. Tato záloha umožňuje spustit i starší web.
- Při výpadku internetu, HTTP chybě, pádu rendereru nebo timeoutu se zobrazí vlastní
  obrazovka s obnovením. Žádná nekonečná prázdná obrazovka.

Uvnitř zůstávají dashboardové sekce a přihlášení. Marketing a platby se otevírají
v systémovém prohlížeči. PDF, účetní exporty a účtenky se stahují s relací aplikace.
Next.js navigace přes `history.pushState` se kontroluje stejně jako plná navigace.

## Sestavení

```powershell
npm run desktop:install
npm run test:desktop
npm run desktop:build
```

Výstup podepsaného vydání: `desktop/release/FAKTURO-Desktop-Setup-1.1.0.exe` a `.sha256`.
`Fakturo-Payload-1.1.0.exe` je vnitřní NSIS balíček; zákazníkům se distribuuje
soubor **Setup**, který obsahuje nové instalační rozhraní.

Build potřebuje Windows, Node 24 a systémový C# kompilátor .NET Framework.
Na počítači zákazníka není potřeba Node, vývojářské nástroje ani lokální server.
Rozhraní je v `desktop/installer/Installer.xaml`, logika v `Installer.cs`.
SHA-256 vloženého balíčku se ověřuje před instalací; CRC ověření NSIS zůstává.
Průběh přípravy používá skutečné přečtené bajty, během samotné instalace je
indikátor neurčitý. Při instalaci se nezavírá rozpracovaná aplikace násilím.

```powershell
# Náhled vzhledu bez instalace:
npm --prefix desktop run installer:preview
# Kontrola skutečného vloženého balíčku bez instalace a bez okna:
Start-Process desktop/release/FAKTURO-Desktop-Setup-1.1.0.exe -ArgumentList '--verify-only' -WindowStyle Hidden -Wait
```

Vývoj aplikace: `npm run desktop:dev`. Produkční doména je v
`desktop/config.json`. V nezabalené aplikaci lze nastavit
`FAKTURO_DESKTOP_ORIGIN=http://localhost:3000`; produkční aplikace override ignoruje.

## Distribuce a web

Webová část verze 1.1 a přejmenování stažení byly nasazeny na `https://fakturo.online` z deploymentu
`fakturo-fxexyawab-vaclavurbanec3-3473s-projects.vercel.app`. Před přepnutím
produkční domény prošel hostovaný build a kontrola capability endpointu,
chráněného dashboardu, přihlášení a nepřihlášeného stažení. Předchozí produkce
pro případ návratu: `fakturo-fdm1pjjdr-vaclavurbanec3-3473s-projects.vercel.app`.

Instalátor se hostuje samostatně na projektu Vercel **fakturo-windows**:

`https://fakturo-windows.vercel.app/FAKTURO-Desktop-Setup-1.1.0.exe`

Aktuální veřejná verze **1.1.0 je stále nepodepsaná**. Přejmenované stažení má
identické bajty jako původní `Fakturo-Setup-1.1.0.exe`; nejde o nové podepsané
vydání ani odstranění varování SmartScreen. SHA-256:
`277c1fff3561f91cc87ee923d1a2d2dfbb5040b49586ec5e1c7c733d55bafc29`.
Starý odkaz zůstává funkční pro již otevřené dashboardy. Před dalším veřejným
vydáním zvyš verzi a dokonči konfiguraci skutečné podpisové identity níže.

Zdroj statické distribuce je `desktop/distribution/`; binární soubory jsou
generované a ignorované Gitem. Soubor má příznak attachment, dlouhou cache a
verzi v názvu. Při vydání kopíruj nový Setup a SHA-256 do této složky a nasaď
projekt fakturo-windows. Zvýšení verze v `desktop/package.json` vyžaduje také
aktualizaci odkazu v distribučním `index.html` a serverové proměnné hlavního webu:

```text
FAKTURO_WINDOWS_DOWNLOAD_URL=https://fakturo-windows.vercel.app/FAKTURO-Desktop-Setup-1.1.0.exe
```

Web fakturo.online stažení od listopadu 2026 nenabízí: nabídka v dashboardu a
sidebaru je odstraněná, `/api/desktop/release` je smazaný a `/api/desktop/download`
vrací `410 Gone`. Už nainstalované aplikace se dál přihlašují přes `/desktop/*`,
`/api/desktop/status` a `/api/desktop/connect`. Samostatný projekt fakturo-windows
(statické úložiště instalátoru) se touto změnou nemění.
Velký instalátor se nepřenáší přes serverless funkci a není v jejím bundle.

Webové změny se zobrazí bez nového instalátoru. Upgrade samotného Electronu
vyžaduje stažení a spuštění nové verze Setup; nativní auto-update není zavedený.
CI `.github/workflows/windows-desktop.yml` sestaví Setup, ověří vložený balíček
a uloží instalátor se SHA-256 jako Actions artifact.

## Podpis a izolace

`npm run desktop:build` i `desktop:build:signed` nyní vyžadují skutečnou podpisovou
identitu. Bez ní build skončí chybou ještě před balením; CI nemá automatickou
zálohu na nepodepsané vydání. Samostatný `npm run desktop:build:unsigned` slouží
jen pro místní testování, nepodepisuje a ukládá výstup do `desktop/release/unsigned/`.
Tato složka se nenahrává jako distribuční CI artifact.

Podporované možnosti (vyber právě jednu):

- Existující platný code-signing certifikát: `WIN_CSC_LINK` a podle potřeby
  `WIN_CSC_KEY_PASSWORD` v prostředí nebo v GitHub Actions secrets. Privátní
  klíč ani heslo nepatří do repozitáře nebo distribuční složky. PFX/P12 jsou
  také výslovně vyloučené z Gitu a zdrojového nasazení webu.
- Certifikát v úložišti Windows nebo na tokenu: lokální `WIN_CSC_SHA1` obsahuje
  jeho 40znakový thumbprint. Soukromý klíč musí být dostupný v prostředí buildu.
  Samotný thumbprint nestačí k použití certifikátu na jiném počítači.
- Microsoft Artifact Signing: ověřená identita a profil **Public Trust**;
  `FAKTURO_SIGNING_PUBLISHER` přesně podle certifikátu, `FAKTURO_SIGNING_ENDPOINT`,
  `FAKTURO_SIGNING_ACCOUNT`, `FAKTURO_SIGNING_PROFILE`. Autentizaci zajišťují
  standardní Azure credentials; připravené CI používá secrets `AZURE_TENANT_ID`,
  `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` a čtyři uvedené GitHub repository variables.
  Public Trust Test ani Private Trust nenahrazují veřejně důvěryhodný podpis.

Používá se SHA-256 a časové razítko; offline podepisování není povolené. Builder
podepisuje hlavní EXE, NSIS instalaci a odinstalátor; po zabalení se podepíše také
vnější WPF Setup. `scripts/verify-signatures.cjs` následně ověří systémovým
`Get-AuthenticodeSignature` platnost podpisu, shodu vydavatele a přítomnost
časového razítka v hlavním EXE, vnitřním balíčku i vnějším Setup. Kontrolní součet
vzniká až po tomto ověření. Chyba podpisu zastaví vydání.

K 21. 10. 2026 není na tomto počítači dostupná podpisová identita; aktuální Setup
má stav `NotSigned`. Ověření identity u autority nebo Microsoftu musí dokončit
provozovatel Faktura. Registrace placené služby ani nákup certifikátu nejsou
součástí provedených změn.

Platný podpis ukáže ověřeného vydavatele, ale nezaručuje okamžité zmizení
SmartScreen u nové aplikace. Reputace se buduje postupně. Vlastní self-signed
certifikát tento problém neřeší. Distribuce aplikace přes Microsoft Store je
samostatná možnost, pokud je cílem odstranit SmartScreen varování při stažení.
Viz [Microsoft: SmartScreen reputation](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation).
Artifact Signing vyžaduje ověření identity a dostupnost závisí na zemi a typu
vydavatele; aktuální podmínky jsou v
[oficiálním průvodci](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart).

Vzdálená stránka nemá Node, má zapnutý sandbox, contextIsolation a webSecurity.
Lokální rozhraní je v samostatném rendereru s CSP a vlastním preloadem. Příkazy
lišty nepřijímá od webové stránky. Protokol lokálního UI podává jen pět explicitních
assetů. Ověřují se původ, main frame a jednorázové převzetí přihlašovacího ticketu.
Žádné ticket URL ani jiné přihlašovací údaje se nelogují.

## Ověření

- Desktop/server testy: skutečná vstupní adresa, otevření lokálního okna před
  sítí, offline obnova, IPC, cookies partition, šifrování/replay, CSRF, downloady.
- Kontroly podepisování odmítají chybějící identitu, neplatný/nepodepsaný soubor,
  chybějící časové razítko a různé vydavatele. Ověření podepsaného vydání s vlastní
  identitou čeká na skutečný certifikát nebo zprovozněnou službu.
- Aktuální nepodepsaný Setup byl kontrolou podpisů skutečně odmítnut. Systémový
  podepsaný Microsoft EXE prošel. Build bez identity skončil očekávanou chybou;
  výslovný lokální unsigned build i kontrola jeho vloženého balíčku prošly.
- Přejmenovaný soubor byl celý stažen z veřejného úložiště: 103 886 336 bajtů,
  shodný SHA-256 s původní verzí. Zůstává `NotSigned`.
- 34 původních produktových testů prošlo; lint a TypeScript bez chyb.
- Skutečný Electron načetl živou přihlašovací stránku Faktura. Osobní přihlášení
  uživatele ani skutečný Google účet nebyly automatizovaně použity.
- Vlastní WPF instalátor byl zkontrolován ve Windows v počátečním a průběhovém
  stavu. `--verify-only` skutečného Setup skončil kódem 0 bez instalace.
- Next.js produkční kompilace, kontrola typů a generování stránek prošly se
  skutečnou konfigurací Vercelu. Starý lokální Vercel CLI měl na Windows chybu
  balení funkcí; web se proto sestavuje na Linuxu v hostovaném buildu.
