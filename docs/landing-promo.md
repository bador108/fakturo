# Nabídka prvního měsíce Pro zdarma

Česká homepage obsahuje kartu a ručně otevírané okno s pěti jednorázovými promo kódy. Jde o jednu akci s pěti kódy, nikoliv automatické vydávání nových kódů každý měsíc.

- Veřejné kódy a cíl měsíčního Pro jsou v `src/lib/promotions/pro-month.ts`. Při výměně kódů zachovat jejich počet a ověřit podmínky včetně jejich jednorázovosti.
- `pro-month-server.ts` pouze čte Stripe: platnost, dostupné použití, produkt, měsíční cenu v CZK a 100% slevu na první platbu. Kontroluje i společný limit podkladového kuponu. Neznámé nebo neodpovídající podmínky nevydává za dostupnou nabídku.
- Veřejný `GET /api/promotions/pro-month` vrací jen stav, dostupné kódy a cenu. Nepřijímá hledaný kód ani jiné parametry. Žádné klíče, interní identifikátory ani údaje zákazníků neposílá do prohlížeče.
- Serverová cache má 30 sekund, veřejná odpověď 15 sekund. Příliš starý serverový snímek nebo chyba poskytovatele vede k neutrálnímu stavu bez dostupných kódů. Okno nabídku při otevření ověří znovu a během otevření obnovuje každou minutu.
- Zkopírování nic nerezervuje ani nespotřebovává. Rozhodující kontrola a uplatnění probíhají v platební bráně. Použité kódy se po obnovení přestanou nabízet; po vyčerpání je zobrazený konec akce.
- Návštěvník si kód zkopíruje, pokračuje přes registraci/přihlášení na `/checkout?plan=pro&billing=monthly` a kód ručně zadá ve Stripe. Cena dalšího měsíce je uvedená v okně. Roční platba promo kódy už dříve nepovolovala a její pravidla se nemění.
- Aktivní předplatné se dál spravuje přes existující zákaznický portál. Akce neslibuje zpětné zvýhodnění stávajících předplatitelů a nezakládá druhé předplatné.

Ověření zahrnuje jednotkové testy `tests/pro-month-offer.test.mjs`, existující platební a přihlašovací regrese a skutečný prohlížeč. Chybové a vyčerpané stavy lze při vizuální kontrole simulovat; skutečné veřejné API se před zveřejněním ověřuje odděleně. Testování nesmí spotřebovat jednorázový kód ani založit živé předplatné.
