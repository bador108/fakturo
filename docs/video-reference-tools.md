# Nástroje z instagramových referencí

Ověřeno 20. 10. 2026 podle skutečných veřejných videí a dokumentace projektů.
Referenční videa a snímky jsou v aktuálním cloudovém workspace
`/workspace/references/instagram-2026-10-20`; nejsou součástí webu ani veřejně
publikované. Přesný původ, kontrolní součty a commity jsou v místním `manifest.json`.

| Reference | Projekt | Použití pro Fakturo |
| --- | --- | --- |
| [Ddbf0vwNqpz](https://www.instagram.com/p/Ddbf0vwNqpz/) | [Blobatar](https://github.com/Alain00/blobatar) | Výchozí SVG profilovky uživatelských účtů bez vlastní fotky v dashboardu. Upřesněno uživatelem 22. 10. 2026; avatar asistenta Faktíka zůstává samostatný. |
| [Dc_cSU9TbCD](https://www.instagram.com/p/Dc_cSU9TbCD/) | [Recordly](https://github.com/webadderallorg/Recordly) | Samostatný editor pro záznam reálné aplikace, kurzoru a jemného přiblížení. Priorita pro příští produktové demo. |
| [DerpKungtI1](https://www.instagram.com/p/DerpKungtI1/) | [MoneyPrinterTurbo](https://github.com/harry0703/MoneyPrinterTurbo) | Kandidát pro výuková krátká videa s vlastním scénářem, médii a hotovým Adamovým audiem. |

## Další produktová videa

1. Zachytit skutečnou práci v aplikaci, zejména souvislou konverzaci s Faktíkem.
2. Recordly použít případně jako samostatný nástroj pro záznam a úpravu obrazovky.
   Dostupnost a export je potřeba ještě ověřit na stroji s grafickým prostředím.
3. Finální kompozici, české titulky a synchronizaci ponechat v Hyperframes.
4. Zachovat schválený hlas Adam z HeyGenu, bez hudby a zvukových efektů podle
   aktuálního zadání. Hlas jiného stejnojmenného poskytovatele není náhrada.
5. Zobrazovat jen skutečně ověřené kroky aplikace. U návrhu faktury neslibovat
   automatické vystavení nebo odeslání bez kontroly a potvrzení uživatele.

## Uložené zdroje a stav

- Blobatar: MIT; checkout `/workspace/video-tools/blobatar`, commit
  `44bdffda5c956563eed11dacfc4bb982e5f333f7`.
- Recordly: AGPLv3 s vlastními podmínkami značky; samostatný editor, nikoliv
  knihovna vložená do webu. Zdrojový checkout `/workspace/video-tools/recordly`,
  commit `e4a9d04860f4cbad3358bda3ac4a2307489f1d03`.
- MoneyPrinterTurbo: MIT; uložené veřejné podklady a konfigurační příklad.
  Zatím není nainstalovaný ani provozně ověřený.

Stažený kód se během původního průzkumu nespouštěl a žádný projekt tehdy nebyl přidaný mezi
závislosti aplikace. Licence zdrojů sama neřeší cenu připojených AI služeb ani
práva k cizím médiím. Při budoucí instalaci použít aktuální dokumentaci a
schválené vlastní podklady.

## Blobatar pro uživatelské účty (22. 10. 2026)

- Přesná závislost `blobatar@2.7.0`, MIT. Jde o procedurální SVG postavičky,
  nikoliv AI fotografie nebo nový skill z SEO repozitáře.
  Licenční oznámení se dodává v `public/avatars/blobatar-license.txt`.
- `src/lib/account-avatar.ts` generuje SVG data URI přímo v aplikaci z Clerk
  `user.id`, bez normalizace velikosti písmen a bez vložení ID do SVG textu.
  Nepoužívá vzdálený endpoint Blobataru ani e-mail jako seed.
- `TopbarAccount` zachovává nativní Clerk `UserButton`, jeho nabídku a přístupnost.
  Fallback se používá jen při `hasImage === false`, v mobilní/desktopové liště
  a náhledu právě aktivního účtu. Vlastní i OAuth fotky se nepřepisují.
  Ostatní účty v přepínači a editor profilu nadále vykresluje Clerk.
- Žádný obrázek se automaticky nenahrává do účtu. Po nahrání vlastní fotky se
  přepne na Clerk; po jejím odstranění se vrátí tentýž Blobatar. Clerk může
  nadále načíst svůj skrytý výchozí obrázek; lokální je generování Blobataru.
- Regrese: `tests/account-avatar.test.mjs` v `npm run test:product`.
