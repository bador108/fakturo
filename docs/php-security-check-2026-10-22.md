# Kontrola použití PHP ve Fakturu

Ověřeno 22.–23. října 2026 při přípravě neodeslaných změn na GitHub.

## Výsledek

V aplikačním kódu a konfiguraci nasazení Faktura není PHP. Web používá
Next.js, React a TypeScript na Node.js; GitHub CI a nakonfigurovaný projekt
Vercel používají Node.js 24. Desktop je Electron. Kvůli níže uvedeným
zranitelnostem není v tomto projektu potřeba instalovat nebo aktualizovat PHP.

Kontrola zahrnula sledované soubory, oba npm manifesty a lockfily, konfiguraci
Next.js/Vercel a všech pět GitHub Actions workflows. Nebyly nalezeny PHP skripty
(`.php`, `.phtml`, `.phar`), Composer manifesty ani konfigurace či spouštění
PHP runtime. Textové zmínky se týkají komentářů o botích požadavcích na
`/wp-login.php` a odkazu na španělský právní zdroj BOE s příponou `txt.php`.
Odkaz na cizí web PHP v aplikaci nespouští.

## Aktuální oznámení PHP

[Oficiální oznámení z 21. října 2026](https://www.php.net/archive/2026.php#2026-10-21-5)
popisuje kritické chyby CVE-2026-109618 a CVE-2026-109619, které mohou umožnit
vzdálené spuštění kódu bez přihlášení. Týkají se PHP instalací zpracovávajících
webové požadavky. Opravy vyšly ve verzích 8.5.12, 8.4.27, 8.3.36 a 8.2.35.
Podrobnosti jsou v [prvním](https://github.com/php/php-src/security/advisories/GHSA-w8hw-w9fx-j79w)
a [druhém](https://github.com/php/php-src/security/advisories/GHSA-6wmf-4rv5-p3rp)
oznámení správců PHP.

Uživatel neuvedl konkrétní CVE, takže nelze potvrdit, zda měl na mysli právě
tuto dvojici chyb. Závěr o nepoužívání PHP ve Fakturu vychází z projektu,
nikoliv z odhadu podle vzhledu webu. Kontrola není auditem interní
infrastruktury externích poskytovatelů ani ostatních aplikací na počítači.
