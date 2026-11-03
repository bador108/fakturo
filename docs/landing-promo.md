# Nabídka prvního měsíce Pro zdarma

Na české homepage se ihned po ověření dostupnosti objeví plovoucí oznámení, jen pokud je dostupný alespoň jeden kód. Nečeká se na žádnou nastavenou prodlevu. Oznámení nezabírá místo v obsahu a neblokuje stránku. Tlačítko otevře okno s pěti jednorázovými promo kódy. Jde o jednu akci s pěti kódy, nikoliv automatické vydávání nových kódů každý měsíc.

- Oznámení lze zavřít křížkem. Zavření se pamatuje v aktuální kartě prohlížeče pomocí `sessionStorage`; pokud úložiště nefunguje, zavření funguje pro dané zobrazení stránky. Ukazuje se jen na viditelné stránce bez jiného otevřeného modálního okna. Oznámení samo nepřebírá fokus ani neotevírá platební bránu.

- Veřejné kódy a cíl měsíčního Pro jsou v `src/lib/promotions/pro-month.ts`. Při výměně kódů zachovat jejich počet a ověřit podmínky včetně jejich jednorázovosti.
- `pro-month-server.ts` pouze čte Stripe: platnost, dostupné použití, produkt, měsíční cenu v CZK a 100% slevu na první platbu. Kontroluje i společný limit podkladového kuponu. Neznámé nebo neodpovídající podmínky nevydává za dostupnou nabídku.
- Veřejný `GET /api/promotions/pro-month` vrací jen stav, dostupné kódy a cenu. Nepřijímá hledaný kód ani jiné parametry. Žádné klíče, interní identifikátory ani údaje zákazníků neposílá do prohlížeče.
- Serverová cache má 30 sekund, veřejná odpověď 15 sekund. U serverového snímku staršího než minutu odpověď nejdřív počká na nové ověření; souběžné obnovení sdílí stejný probíhající dotaz. Samotná delší pauza mezi návštěvami proto nevytvoří falešnou nedostupnost. Chyba poskytovatele vede k neutrálnímu stavu bez dostupných kódů. Okno nabídku při otevření ověří znovu a během otevření obnovuje každou minutu.
- Zkopírování nic nerezervuje ani nespotřebovává. Rozhodující kontrola a uplatnění probíhají v platební bráně. Použité kódy se po obnovení přestanou nabízet; po vyčerpání je zobrazený konec akce.
- Návštěvník si kód zkopíruje, pokračuje přes registraci/přihlášení na `/checkout?plan=pro&billing=monthly` a kód ručně zadá ve Stripe. Cena dalšího měsíce je uvedená v okně. Roční platba promo kódy už dříve nepovolovala a její pravidla se nemění.
- Aktivní předplatné se dál spravuje přes existující zákaznický portál. Akce neslibuje zpětné zvýhodnění stávajících předplatitelů a nezakládá druhé předplatné.

Ověření zahrnuje jednotkové testy `tests/pro-month-offer.test.mjs`, existující platební a přihlašovací regrese a skutečný prohlížeč. Chybové a vyčerpané stavy lze při vizuální kontrole simulovat; skutečné veřejné API se před zveřejněním ověřuje odděleně. Testování nesmí spotřebovat jednorázový kód ani založit živé předplatné.

## Vizuální úprava 2. 11. 2026

Oznámení používá lokální variabilní písmo Geist z existujících fontů projektu,
světlou šalvějovou plochu a vrstvenou ilustraci dárkového kuponu vytvořenou v CSS.
Nadpis „První měsíc na nás“ doplňuje výslovná informace o měsíci Fakturo Pro zdarma.
Grafika je dekorativní a skrytá pro čtečky; neobsahuje použitelný promo kód.
Pět dílků pod aktuálním počtem odpovídá skutečně ověřené dostupnosti.
Tlačítko „Vybrat kupon zdarma“ otevírá stávající dialog; cena obnovy a možnost
zrušení jsou viditelné přímo v oznámení.

Inspirace: typografická hierarchie [Linear](https://linear.app/) a práce s hloubkou
na [Raycast Pro](https://www.raycast.com/pro). Původní blok „PRO / 01 měsíc“ byl odstraněn.
Návrh používá vlastní ilustraci a barvy Faktura, bez převzatých značek a obrázků.
Na počítači je karta vlevo dole; na mobilu má šířku viewportu s okraji a odsazení
nad plovoucími ovladači. Při malé výšce lze obsah oznámení posouvat.

Logika nabídky, ověření dostupnosti, checkout a paměť zavření zůstávají stejné.
Ověřeno: lint, TypeScript a lokální browser QA se syntetickými kódy při šířkách
1280, 768, 390 a 320 px (otevření, Escape a návrat fokusu, změna počtu z pěti na dva,
vyčerpaný stav). Kupon se neuplatňoval a checkout se neotevíral.
Při 320 px má homepage již existující přesah na 368 px i bez oznámení;
samotné oznámení a jeho obsah nepřetékají.
Finální náhledy jsou v output/promo-final-*.png. Produkčním cílem je webový Vercel projekt `fakturo` s doménou `fakturo.online`.

## Oprava hoveru a zátěže v klidu 2. 11. 2026

Tlačítko má trvale neprůhlednou barvu a stejnou gradientovou vrstvu v obou stavech.
Hover animuje pouze barvu; neodstraňuje gradient nad průhledným pozadím a neanimuje stín.
Kontrola kolidujících dialogů reaguje na změny DOM, viditelnosti a velikosti okna,
namísto procházení stránky každých 250 ms. Obnovení dostupnosti kuponů zůstává stejné.

Na přání uživatele má Faktík opět původní průběžně animovanou ikonu i v zavřeném
tlačítku. Respektování omezeného pohybu zůstává zachované. Optimalizace hoveru
kuponového tlačítka a kontroly kolidujících dialogů zůstávají aktivní.

Browser QA ověřuje barvu v jednotlivých snímcích při najetí i odjetí, dialogy včetně
skrytých rodičů, obnovu fokusu, statický/animovaný stav Faktíka a omezený pohyb.
Měření a kontrolní skripty jsou v output/promo-hover-*, output/promo-modal-qa.cjs
a output/launcher-motion-qa.cjs. Neprovádí se uplatnění kuponu ani odeslání zprávy.
