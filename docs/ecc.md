# ECC ve Fakturu

ECC je sada vývojových postupů a nástrojů pro AI asistenta, nikoli závislost
webové nebo Windows aplikace. Používá se jako nativní plugin Codexu `ecc@ecc`.

## Zdroj a verze

- Repozitář: <https://github.com/affaan-m/ECC>
- Verze: `2.2.3`, licence MIT
- Prověřený commit: `c05b2d6614f62f6db0047669aa4eefb223d478f9` (tag `v2.2.3`)
- Codex CLI při instalaci: `0.160.1`
- Marketplace: `ecc`, připnutý na uvedený commit

Instalace používá oficiální životní cyklus pluginů:

```powershell
codex plugin marketplace add affaan-m/ECC --ref c05b2d6614f62f6db0047669aa4eefb223d478f9
codex plugin add ecc@ecc
codex plugin list --json
```

Plugin je uložen v uživatelské cache Codexu. Kopie zdroje v `output/tooling/`
slouží jen k prověření; tato složka je ignorována Gitem a při nasazení Vercelu.
ECC se nepřidává do `package.json` Faktura ani do instalačního EXE.

Po instalaci restartuj Codex, aby nová relace načetla dovednosti pluginu.
Pro běžnou práci není potřeba spouštět další obecný ECC instalátor ani kopírovat
jeho `.codex/config.toml`. Výběr užitečných postupů a příkazy projektu jsou v
kořenovém `AGENTS.md`.

## Rozsah instalace

Nativní plugin dodává dovednosti z `skills/`, konfiguraci jednoho Chrome DevTools
MCP serveru (`chrome-devtools-mcp@1.10.1`) a jeden hook `SessionStart`.
Při tomto nastavení se nespouští npm instalátor ECC, nespouští se jeho MCP server
a nepřidává se schválení automatických hooků.

Schválení hooků je v Codexu oddělené od instalace pluginu. `SessionStart` může
číst a zapisovat lokální poznámky a ve výchozím nastavení promazávat ECC soubory
`*-session.tmp` starší než 30 dní ve složkách pod `~/.claude`. Pro používání
dovedností není toto automatické spouštění potřeba.

## Použití

Pro Fakturo jsou vhodné zejména `security-review`, `verification-loop`,
`frontend-patterns`, `frontend-design-direction`, `e2e-testing` a
`coding-standards`. Každý postup se přizpůsobuje existujícím nástrojům projektu.
Samotná instalace ECC neznamená bezpečnostní audit celé aplikace ani ověření
skutečného osobního přihlášení nebo instalace ve Windows.

## Kontrola a aktualizace

Registraci ověří `codex plugin list --json`. Úplnost souborů v cache ověřuje
`scripts/codex/check-plugin-cache.js` z ECC. Před aktualizací prověř novou verzi
a její hooky; změna hashe hooku vyžaduje nové schválení v Codexu.
Neinstaluj současně starý sync skript a nativní plugin.

ECC neřeší podpis vydavatele ani SmartScreen. Bezplatná distribuce podepsaného
MSIX přes Microsoft Store je samostatný krok pro Windows aplikaci.
