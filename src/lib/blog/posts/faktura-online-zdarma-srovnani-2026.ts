import type { Post } from '../types'
import { PRICES } from '@/lib/pricing'
import { FAKTUROID_PRICING, IDOKLAD_PRICING } from '../sources'

export const fakturaZdarmaSrovnani: Post = {
  slug: 'faktura-online-zdarma-srovnani-2026',
  title: 'Fakturace zdarma v roce 2026: Fakturo, Fakturoid a iDoklad',
  seoTitle: 'Fakturo vs. Fakturoid vs. iDoklad: tarify zdarma 2026',
  description: 'Fakturo, Fakturoid nebo iDoklad? Srovnej fakturaci zdarma podle počtu klientů, práce s platbami a exportů. Vyber si nástroj podle svých zakázek.',
  category: 'Šablony a nástroje',
  published: '2026-10-19',
  updated: '2026-11-04',
  related: ['jak-vystavit-fakturu', 'vzor-faktury', 'parovani-plateb-z-bankovniho-vypisu'],
  sources: [
    { title: 'Fakturo: ceník', url: 'https://fakturo.online/cenik', detail: 'Vlastní ceny a rozsah plánů jsou přebírány ze společné konfigurace produktu.', checked: '2026-10-22' },
    FAKTUROID_PRICING,
    IDOKLAD_PRICING,
  ],
  blocks: [
    { t: 'p', text: 'Hledáš [fakturu online zdarma](/faktura-online-zdarma)? Začni tím, kolik máš klientů a co chceš dělat po odeslání PDF. Jedna faktura bez registrace je jiná potřeba než pravidelná fakturace s přehledem o platbách.' },
    { t: 'p', text: '**Kdo srovnání vydává:** Fakturo, tedy provozovatel jedné z porovnávaných služeb. Níže porovnáváme veřejné ceníky otevřené 22. října 2026 a vlastní rozsah produktu. Nejde o nezávislý uživatelský test ani měření rychlosti konkurence. Funkce jsme netestovali v přihlášených účtech Fakturoidu a iDokladu.' },
    { t: 'h2', text: 'Co mají dlouhodobě bezplatné plány společné' },
    { t: 'ul', items: [
      '**Fakturo Zdarma:** neomezené faktury až pro 5 klientů, PDF a QR platba. Vedle účtu nabízí také samostatný generátor bez registrace.',
      '**Fakturoid Zdarma:** podle oficiálního ceníku neomezené faktury až pro 5 různých odběratelů, QR faktura a mobilní aplikace.',
      '**iDoklad Zdarma:** podle oficiálního ceníku fakturace pro 5 vybraných kontaktů. Tento tarif je jiný než 60denní vyzkoušení Prémiového předplatného.',
    ] },
    { t: 'h2', text: 'Nejdřív si ujasni co potřebuješ' },
    { t: 'ul', items: ['**Jednorázová faktura** — stačí formulář, kontrola údajů a PDF ke stažení.', '**Opakované zakázky** — hodí se uložené kontakty, historie a navazující čísla faktur.', '**Kontrola úhrad** — zjisti, jestli nástroj pracuje s výpisem, přímým napojením banky, nebo ručním označením.', '**Účetní** — předem si domluv formát exportu. Samotné PDF jí nemusí stačit.'] },
    { t: 'h2', text: 'Fakturo' },
    { t: 'p', text: `Bez registrace použiješ [generátor faktur](/faktura-online-zdarma). S Free účtem vystavíš neomezeně faktur pro až 5 klientů. Zahrnuje PDF, QR platbu, odesílání e-mailem a párování plateb z nahraného výpisu. Free plán není časově omezený.` },
    { t: 'p', text: `Start stojí ${PRICES.start.monthly} Kč měsíčně při měsíční platbě. Přidá neomezené klienty, cizí měny a účetní exporty. Pro za ${PRICES.pro.monthly} Kč měsíčně při měsíční platbě přidává pravidelné faktury a automatické upomínky. Roční platba má jinou měsíční cenu. Přesný rozsah najdeš v [ceníku Fakturo](/cenik).` },
    { t: 'h2', text: 'Fakturoid' },
    { t: 'p', text: 'V [oficiálním ceníku Fakturoidu](https://www.fakturoid.cz/cenik) je trvalý tarif Zdarma s neomezeným počtem faktur až pěti různým odběratelům. Placený tarif Na lehko přidává neomezené odběratele a účetní exporty; automatické párování a upomínky jsou uvedeny u tarifu Na každý den. Při porovnání ceny zvol stejnou délku platby a režim DPH.' },
    { t: 'h2', text: 'iDoklad' },
    { t: 'p', text: 'V [oficiálním ceníku iDokladu](https://www.idoklad.cz/cenik) je tarif Zdarma pro 5 kontaktů i 60denní vyzkoušení Prémiového předplatného. Základní placené předplatné přidává neomezený adresář a napojení na software účetní; bankovní propojení, automatické párování a upomínky jsou uvedeny u Oblíbeného. U zveřejněných cen rozliš měsíční, čtvrtletní a roční platbu; jsou bez DPH.' },
    { t: 'h2', text: 'Jak si nástroje porovnat na jedné zakázce' },
    { t: 'ol', items: ['Připrav stejného vzorového klienta a tři položky. Použij smyšlené údaje, ne reálnou zakázku.', 'Zkus vystavit PDF a najdi v něm účet, splatnost, variabilní symbol a QR platbu.', 'Zjisti, co bude stát přidání dalšího klienta a funkce, kterou potřebuješ.', 'Ověř s účetní, zda jí sedí export. Teprve potom přenášej historii.'] },
    { t: 'p', text: 'Ceny a limity konkurence se mění. Rozhodující je aktuální ceník konkrétní služby. Vlastní tabulku si doplň datem ověření, způsobem platby a tím, zda je cena s DPH. Přehled [funkcí Fakturo](/funkce) ti pomůže srovnávat stejný rozsah.' },
    { t: 'faq', items: [
      { q: 'Kde vystavím fakturu online zdarma bez registrace?', a: 'V [generátoru Fakturo](/faktura-online-zdarma). Vyplníš údaje a stáhneš PDF. Pro uložené klienty a historii si můžeš založit Free účet.' },
      { q: 'Jaký je rozdíl mezi Free plánem a zkušební verzí?', a: 'Free plán Fakturo není časově omezený. Má limit až 5 různých klientů. U ostatních služeb si v ceníku ověř, jestli jde o trvalý tarif, nebo dočasné vyzkoušení.' },
      { q: 'Který nástroj je nejlepší pro OSVČ?', a: 'Záleží na počtu klientů, způsobu kontroly plateb a požadavcích účetní. Pro jednu fakturu stačí generátor. Pro pravidelné zakázky porovnej uložené kontakty, exporty a cenu celého potřebného plánu.' },
    ] },
  ],
}
