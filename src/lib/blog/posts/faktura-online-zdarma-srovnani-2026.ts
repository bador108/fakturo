import type { Post } from '../types'
import { PRICES } from '@/lib/pricing'

export const fakturaZdarmaSrovnani: Post = {
  slug: 'faktura-online-zdarma-srovnani-2026',
  title: 'Faktura online zdarma: srovnání 2026',
  seoTitle: 'Faktura online zdarma 2026 — Fakturo vs Fakturoid vs iDoklad',
  description: 'Fakturo, Fakturoid nebo iDoklad? Srovnej fakturaci zdarma podle počtu klientů, práce s platbami a exportů. Vyber si nástroj podle svých zakázek.',
  category: 'Šablony a nástroje',
  published: '2026-10-19',
  related: ['jak-vystavit-fakturu', 'vzor-faktury', 'parovani-plateb-z-bankovniho-vypisu'],
  blocks: [
    { t: 'p', text: 'Hledáš [fakturu online zdarma](/faktura-online-zdarma)? Začni tím, kolik máš klientů a co chceš dělat po odeslání PDF. Jedna faktura bez registrace je jiná potřeba než pravidelná fakturace s přehledem o platbách.' },
    { t: 'h2', text: 'Nejdřív si ujasni co potřebuješ' },
    { t: 'ul', items: ['**Jednorázová faktura** — stačí formulář, kontrola údajů a PDF ke stažení.', '**Opakované zakázky** — hodí se uložené kontakty, historie a navazující čísla faktur.', '**Kontrola úhrad** — zjisti, jestli nástroj pracuje s výpisem, přímým napojením banky, nebo ručním označením.', '**Účetní** — předem si domluv formát exportu. Samotné PDF jí nemusí stačit.'] },
    { t: 'h2', text: 'Fakturo' },
    { t: 'p', text: `Bez registrace použiješ [generátor faktur](/generator-faktur). S Free účtem vystavíš neomezeně faktur pro až 5 klientů. Zahrnuje PDF, QR platbu, odesílání e-mailem a párování plateb z nahraného výpisu. Free plán není časově omezený.` },
    { t: 'p', text: `Start stojí ${PRICES.start.monthly} Kč měsíčně při měsíční platbě. Přidá neomezené klienty, cizí měny a účetní exporty. Pro za ${PRICES.pro.monthly} Kč měsíčně při měsíční platbě přidává pravidelné faktury a automatické upomínky. Roční platba má jinou měsíční cenu. Přesný rozsah najdeš v [ceníku Fakturo](/cenik).` },
    { t: 'h2', text: 'Fakturoid' },
    { t: 'p', text: 'U Fakturoidu porovnej bezplatnou a placenou variantu v [aktuálním ceníku](https://www.fakturoid.cz/cenik). Sleduj hlavně limit odběratelů a tarif, ve kterém dostaneš funkce, které používáš každý měsíc. Do srovnání si napiš také požadovaný způsob práce s bankou a export pro účetní.' },
    { t: 'h2', text: 'iDoklad' },
    { t: 'p', text: 'U iDokladu projdi [aktuální ceník](https://www.idoklad.cz/cenik) a rozliš zkušební přístup od dlouhodobého tarifu. Ověř si limity kontaktů, faktur a návaznost na účetní program, ve kterém pracuje tvoje účetní. Porovnávej funkce konkrétního plánu, ne jen úvodní cenu.' },
    { t: 'h2', text: 'Jak si nástroje porovnat na jedné zakázce' },
    { t: 'ol', items: ['Připrav stejného vzorového klienta a tři položky. Použij smyšlené údaje, ne reálnou zakázku.', 'Zkus vystavit PDF a najdi v něm účet, splatnost, variabilní symbol a QR platbu.', 'Zjisti, co bude stát přidání dalšího klienta a funkce, kterou potřebuješ.', 'Ověř s účetní, zda jí sedí export. Teprve potom přenášej historii.'] },
    { t: 'p', text: 'Ceny a limity konkurence se mění. Rozhodující je aktuální ceník konkrétní služby. Vlastní tabulku si doplň datem ověření, způsobem platby a tím, zda je cena s DPH. Přehled [funkcí Fakturo](/funkce) ti pomůže srovnávat stejný rozsah.' },
    { t: 'faq', items: [
      { q: 'Kde vystavím fakturu online zdarma bez registrace?', a: 'V [generátoru Fakturo](/generator-faktur). Vyplníš údaje a stáhneš PDF. Pro uložené klienty a historii si můžeš založit Free účet.' },
      { q: 'Jaký je rozdíl mezi Free plánem a zkušební verzí?', a: 'Free plán Fakturo není časově omezený. Má limit až 5 různých klientů. U ostatních služeb si v ceníku ověř, jestli jde o trvalý tarif, nebo dočasné vyzkoušení.' },
      { q: 'Který nástroj je nejlepší pro OSVČ?', a: 'Záleží na počtu klientů, způsobu kontroly plateb a požadavcích účetní. Pro jednu fakturu stačí generátor. Pro pravidelné zakázky porovnej uložené kontakty, exporty a cenu celého potřebného plánu.' },
    ] },
  ],
}
