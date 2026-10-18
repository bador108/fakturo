# Faktík — widget podle dodané předlohy

Faktík používá původní geometrii modelu **Cloudee** z
[Bible Strong Avatar Lab](https://github.com/smontlouis/bible-strong-avatar-lab),
revize `79fe9ba06e4874b11394b8e8a3f2c493c9d197ba`.
Název, černá barva těla `#171b1b` a bílé oči odpovídají obrázku dodanému uživatelem.
Nejde o nově překreslený tvar ani o převzetí nedostupného kódu z jiného účtu.

## Rozhraní

- Světlá hlavička „Faktík / Tvůj parťák z Faktura“.
- Avatar je uvnitř panelu na jemném žlutozeleném pozadí.
- Motto „Méně papírování. Více času pro tebe.“
- Mintová uvítací zpráva a tlačítko „Jak vystavit fakturu?“.
- Pole „Napiš mi…“, odeslání a odkaz „Avatar Lab · AGPL 3.0“.
- Desktop: šířka 384 px, výška 640 px, 20 px od pravého okraje a 116 px zdola.
- Na menších obrazovkách se panel zmenšuje podle dostupné výšky a šířky.

## Implementace

`src/components/assistant/faktik.avatar.json` zachovává původní tělo Cloudee,
oči, výrazy a animace. `FakturoAvatar.tsx` na klientovi načítá
`@bible-strong/avatar-web@0.1.0`, který funguje se stávajícím Reactem 18.
Při čekání na odpověď používá `thinking`, jinak `idle`.
Statické ikony a počáteční obrázek používají `public/assistant/faktik.svg`,
vykreslený ze stejné definice. Živý controller se při zavření zničí.
Renderer respektuje omezený pohyb v nastavení systému.

Připojení na Botcraft i tvar požadavku `{ botId, messages, domain }` zůstávají
zachované. Úvodní zpráva a vzhled jsou pevně podle předlohy; konfigurace Botcraftu
může doplnit doporučené otázky. Načtení konfigurace nepřepíše rozepsaný rozhovor.
Escape zavře panel a vrátí zaměření na spouštěcí tlačítko. Po dokončení odpovědi
se zaměření vrátí na vstup až po jeho opětovném povolení.

## Ověření

18. října 2026: TypeScript a Next.js lint. Prohlížečové kontroly skutečné homepage
ve velikostech 1440 × 1000, 390 × 844 a 360 × 640: výchozí identita a barvy,
animace, doporučená otázka, čekání na odpověď, kontrakt požadavku, zobrazení
odpovědi, Escape, vrácení zaměření, úklid controlleru a umístění panelu bez přetečení.
Samostatně ověřen omezený pohyb. Backend vracel simulované testovací odpovědi;
reálná dostupnost Botcraftu nebyla tímto testem ověřena.

Náhledy a kontrolní skript jsou v `/workspace/avatar-research/faktik-review/`.
Odmítnutá předchozí varianta Nova je zálohovaná mimo checkout v
`/workspace/avatar-research/rejected-nova/`.

## Zdrojový kód z druhého účtu — dosud nepřevzatý

Sdílený odkaz: https://chatgpt.com/s/cx_6ad50e372f2481918e3a4a7dd8032b1d

Aktuální cloudová síť načtení odmítla chybou proxy 403. Rozhraní historie úloh
neumí tento sdílený identifikátor načíst jako konverzaci. V návrhu nastavení
prostředí byla přidaná doména `chatgpt.com`, se zachováním ostatních domén.
Návrh vyžaduje uložení a publikování prostředí uživatelem. Samotné uložení návrhu
nepotvrzuje přístup ani načtení odkazu. Všechny ostatní rozpracované funkce
z odkazované úlohy zůstávají neověřené; nevydávat je za převzaté nebo hotové.
Po získání přístupu nebo exportu porovnat a navázat na skutečné změny.

## Licence

Avatar a runtime jsou AGPL-3.0-only. Znění licence, atribuce a odkazy na zdrojový
kód jsou v `public/assistant/`. Tato integrace neuděluje výjimku z podmínek
původní licence; při nasazení a distribuci se musí splnit její požadavky
na zpřístupnění odpovídajících zdrojů.
