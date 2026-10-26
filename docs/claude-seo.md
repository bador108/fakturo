# Claude SEO v Codexu

Na přání vlastníka byl 22. října 2026 importován [AgriciDaniel/claude-seo](https://github.com/AgriciDaniel/claude-seo) do lokálních Codex skills.

- Zdrojová verze: `2.5.0`.
- Přesný commit: `6be93f45064ffbadced572b5d5c95f55fd263af0`.
- Licence: MIT; originální licenční soubory a podklady jsou zachované.
- Hlavní skill: [claude-seo/SKILL.md](C:/Users/vacla/.codex/skills/claude-seo/SKILL.md).
- Importováno 26 modulů: hlavní `claude-seo` a 25 modulů `seo-*`.
- Projektové závislosti v `package.json` se touto instalací nemění.

## Rozdíl proti původnímu pluginu

Původní projekt je plugin pro Claude Code. Zde je importovaný jako soubor Codex skills, s lokální kompatibilitou pro PowerShell. Nejde o nativně registrovaný Claude plugin v aplikaci Codex.

Instalace proběhla pomocí standardního Codex `skill-installer` ze zafixovaného commitu. Sdílené Python skripty, reference, data, šablony a agentní podklady jsou připojené k hlavnímu skillu. Cesty v Markdown instrukcích byly upravené pro toto umístění. Hlavní skill má jméno `claude-seo`, aby se nepletl s existujícím `ecc:seo`.

Claude slash příkazy jako `/seo page` zde označují postupy, nikoliv nové zaregistrované terminálové příkazy. V Codexu lze napsat například:

> Použij seo-page a seo-geo na https://fakturo.online a ulož ověřená zjištění do dokumentu.

Codex načte nové skills od následujícího tahu. V instalačním tahu lze jejich instrukce přečíst přímo ze souborů a použít nástroje přes níže uvedený launcher.

## Runtime na Windows

PowerShell adaptér [claude-seo.ps1](C:/Users/vacla/.codex/skills/claude-seo/scripts/claude-seo.ps1) volá původní `runtime.py`. Používá základní Python 3.14 a vlastní prostředí v `C:/Users/vacla/.codex/skills/claude-seo/runtime-data`.

Všechny Python nástroje spouštět přes tento spravovaný runtime. Nevkládat balíčky do globálního Pythonu jako náhradu za jeho inicializaci. Původní `runtime.py`, `fetch_page.py`, `parse_html.py`, `url_safety.py` a `requirements.txt` mají při importu stejný SHA-256 jako zdrojové soubory.

Diagnostika po instalaci potvrdila `ready: true`, `browser_ready: true`, verzi 2.5.0 a Python 3.14. Stažení HTML, parsování, hledání sitemap, prohlížečová analýza a mobilní screenshot byly úspěšně spuštěné přes spravovaný runtime.

```powershell
# Stav prostředí, bez výpisu přihlašovacích hodnot
& 'C:/Users/vacla/.codex/skills/claude-seo/scripts/claude-seo.ps1' doctor --json

# Zjištění a ověření sitemap veřejného webu
& 'C:/Users/vacla/.codex/skills/claude-seo/scripts/claude-seo.ps1' run sitemap_discovery.py https://fakturo.online --json

# Stažení stránky do lokálního HTML a jeho analýza
& 'C:/Users/vacla/.codex/skills/claude-seo/scripts/claude-seo.ps1' run fetch_page.py https://fakturo.online --output output/audit/claude-seo/home.html
& 'C:/Users/vacla/.codex/skills/claude-seo/scripts/claude-seo.ps1' run parse_html.py output/audit/claude-seo/home.html --url https://fakturo.online --json
```

Příkazy s relativním výstupem předpokládají pracovní složku `D:/fakturo-master`. Výsledky v `output/audit` jsou lokální a ignorované Gitem. Případná oprava prostředí používá tentýž launcher s `setup`.

## Rozsah použití a omezení

- Oprávnění hostitele, uživatelský rozsah, `AGENTS.md` a ochrana údajů mají přednost před upstream šablonami.
- Agentní podklady jsou referenční instrukce; delegování zajišťují nástroje Codexu a jeho aktuální model.
- Automatické Claude hooks nebyly zapojené do Codexu. Placené datové služby ani jejich účty nebyly aktivované.
- Přístup do Google Search Console, GA4, Bing a placených SEO API nevzniká samotnou instalací. Bez jejich dat nelze tvrdit skutečné pozice, návštěvnost ani konverze.
- Minimální délky textů, anglické jazykové skóre, délky titulků a GEO korelace z balíčku jsou pomocné heuristiky. Nejsou to požadavky Googlu ani důvod natahovat český text. Současná oficiální dokumentace a důkazy konkrétní stránky mají přednost.
- Nevytvářet výsledné skóre pro kategorie, které nebyly změřené. Dostupnost `llms.txt` neznamená garanci AI citací.
- Před aktualizací znovu zkontrolovat změny a zaznamenat nový commit. Instalace není přepojená na automatické aktualizace `main`.

## Použití na Fakturo

Aktuální plán je v [marketing-seo-aio-geo-plan-2026-10-22.md](D:/fakturo-master/docs/marketing-seo-aio-geo-plan-2026-10-22.md). Navazující ověření pomocí importovaných postupů a nástrojů je v [claude-seo-verification-2026-10-22.md](D:/fakturo-master/docs/claude-seo-verification-2026-10-22.md). Instalace nástrojů sama není nasazením SEO změn na web.
